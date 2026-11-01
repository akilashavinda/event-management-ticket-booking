require("dotenv").config({ path: require("path").join(__dirname, ".env") });
const dns = require("dns");
const crypto = require("crypto");
const dnsServers = String(process.env.MONGO_DNS_SERVERS || "1.1.1.1").split(",").map((server) => server.trim()).filter(Boolean);
if (dnsServers.length) dns.setServers(dnsServers);
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const userRoutes = require("./routes/userRoutes");
const eventRoutes = require("./routes/eventRoutes");
const bookingRoutes = require("./routes/bookingRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const onlineRoutes = require("./routes/onlineRoutes");
const Event = require("./models/Event");
const Booking = require("./models/Booking");
const { seedFeaturedEvents } = require("./services/featuredEvents");
const { sendUpcomingOnlineReminders } = require("./services/eventReminders");

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const allowedOrigins = String(process.env.CLIENT_ORIGIN || "http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174")
    .split(",").map((origin) => origin.trim()).filter(Boolean);

app.disable("x-powered-by");
app.use(cors({
    origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
        return callback(new Error("This origin is not allowed by the API"));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
}));
app.use(express.json({ limit: "3mb" }));
app.use(express.urlencoded({ extended: false }));

app.get("/", (_req, res) => res.json({ name: "EventHub API", status: "running" }));
app.get("/api/health", (_req, res) => res.status(mongoose.connection.readyState === 1 ? 200 : 503).json({
    status: mongoose.connection.readyState === 1 ? "ok" : "database unavailable",
    database: mongoose.connection.readyState === 1 ? "connected" : "disconnected"
}));
app.use("/api/users", userRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/online", onlineRoutes);
app.use((_req, res) => res.status(404).json({ message: "API route not found" }));
app.use((error, _req, res, _next) => {
    if (error.type === "entity.too.large") return res.status(413).json({ message: "Request body is too large" });
    if (error.message === "This origin is not allowed by the API") return res.status(403).json({ message: error.message });
    console.error("Unhandled API error", error);
    res.status(500).json({ message: "An unexpected server error occurred" });
});

async function start() {
    if (!process.env.MONGO_URI) throw new Error("MONGO_URI is missing. Add your MongoDB connection string to backend/.env.");
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw new Error("JWT_SECRET must be at least 32 characters. Add a private random secret to backend/.env.");
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
    await normalizeExistingEvents();
    await seedFeaturedEvents({ insertMissing: process.env.SEED_FEATURED_EVENTS === "true" });
    // Reminder delivery is optional; it activates when SMTP is configured.
    const reminderTimer = setInterval(() => {
        sendUpcomingOnlineReminders().catch((error) => console.error("Online reminder scheduler failed", error));
    }, 5 * 60 * 1000);
    sendUpcomingOnlineReminders().catch((error) => console.error("Online reminder scheduler failed", error));
    const paymentExpiryTimer = setInterval(() => {
        paymentRoutes.expirePendingPayments().catch((error) => console.error("Payment expiry scheduler failed", error));
    }, 60 * 1000);
    paymentRoutes.expirePendingPayments().catch((error) => console.error("Payment expiry scheduler failed", error));
    const server = app.listen(PORT, () => console.log(`EventHub API listening on http://localhost:${PORT}`));
    const shutdown = async (signal) => {
        console.log(`${signal} received; closing the API`);
        clearInterval(reminderTimer);
        clearInterval(paymentExpiryTimer);
        server.close(async () => {
            await mongoose.disconnect();
            process.exit(0);
        });
    };
    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));
}

async function normalizeExistingEvents() {
    await Event.updateMany({ capacity: { $exists: false } }, { $set: { capacity: 100 } });
    const eventsWithoutInventory = await Event.find({ ticketsSold: { $exists: false } }).select("_id").lean();
    if (eventsWithoutInventory.length) {
        const eventIds = eventsWithoutInventory.map((event) => event._id);
        const totals = await Booking.aggregate([
            { $match: { event: { $in: eventIds }, status: "confirmed" } },
            { $group: { _id: "$event", ticketsSold: { $sum: "$quantity" } } }
        ]);
        const soldByEvent = new Map(totals.map((item) => [String(item._id), item.ticketsSold]));
        await Event.bulkWrite(eventsWithoutInventory.map(({ _id }) => ({
            updateOne: { filter: { _id, ticketsSold: { $exists: false } }, update: { $set: { ticketsSold: soldByEvent.get(String(_id)) || 0 } } }
        })));
    }

    const eventsWithoutTicketTypes = await Event.find({ $or: [{ ticketTypes: { $exists: false } }, { ticketTypes: { $size: 0 } }] });
    for (const event of eventsWithoutTicketTypes) {
        const existingCapacity = Number(event.capacity || 100);
        const alreadySold = Number(event.ticketsSold || 0);
        const standardCapacity = Math.max(existingCapacity, alreadySold);
        event.capacity = standardCapacity;
        event.ticketTypes = [
            { name: "Standard", price: Number(event.price || 0), capacity: standardCapacity, sold: alreadySold },
            { name: "VIP", price: Number(event.price || 0) * 2, capacity: 0, sold: 0 },
            { name: "Early Bird", price: Number(event.price || 0) * 0.8, capacity: 0, sold: 0 }
        ];
        await event.save();
    }

    // Confirmed bookings are the source of truth for sold counts. This also
    // releases stale inventory left behind by an interrupted booking/cancel.
    const confirmedSales = await Booking.aggregate([
        { $match: { status: "confirmed" } },
        { $group: { _id: { event: "$event", ticketType: { $ifNull: ["$ticketType", "Standard"] } }, quantity: { $sum: "$quantity" } } }
    ]);
    const soldByEvent = new Map();
    for (const sale of confirmedSales) {
        const key = String(sale._id.event);
        if (!soldByEvent.has(key)) soldByEvent.set(key, new Map());
        soldByEvent.get(key).set(sale._id.ticketType, sale.quantity);
    }
    const eventsToReconcile = await Event.find({ ticketTypes: { $exists: true, $ne: [] } });
    for (const event of eventsToReconcile) {
        const sales = soldByEvent.get(String(event._id)) || new Map();
        const totalSold = [...sales.values()].reduce((sum, quantity) => sum + quantity, 0);
        let changed = Number(event.ticketsSold || 0) !== totalSold;
        event.ticketsSold = totalSold;
        if (Number(event.capacity || 0) < totalSold) {
            event.capacity = totalSold;
            changed = true;
        }
        for (const tier of event.ticketTypes) {
            const tierSold = sales.get(tier.name) || 0;
            if (Number(tier.sold || 0) !== tierSold) changed = true;
            tier.sold = tierSold;
            if (Number(tier.capacity || 0) < tierSold) {
                tier.capacity = tierSold;
                changed = true;
            }
        }
        if (changed) await event.save();
    }

    // Repair events created while tier capacity was missing or saved as zero.
    // Keep recorded tier sales, and put any genuinely remaining event capacity
    // into Standard so those events remain bookable after the schema upgrade.
    const eventsWithTiers = await Event.find({ ticketTypes: { $exists: true, $ne: [] } });
    for (const event of eventsWithTiers) {
        const eventRemaining = Math.max(0, Number(event.capacity || 0) - Number(event.ticketsSold || 0));
        const tierRemaining = event.ticketTypes.reduce((sum, tier) => sum + Math.max(0, Number(tier.capacity || 0) - Number(tier.sold || 0)), 0);
        if (eventRemaining > tierRemaining) {
            const standard = event.ticketTypes.find((tier) => tier.name === "Standard");
            if (standard) standard.capacity += eventRemaining - tierRemaining;
            else event.ticketTypes.push({ name: "Standard", price: Number(event.price || 0), capacity: eventRemaining, sold: 0 });
            await event.save();
            console.log(`Restored ${eventRemaining - tierRemaining} Standard ticket(s) for event ${event._id}`);
        }
    }

    const bookingsWithoutTicketSnapshot = await Booking.find({ $or: [{ ticketType: { $exists: false } }, { unitPrice: { $exists: false } }] });
    for (const booking of bookingsWithoutTicketSnapshot) {
        const event = await Event.findById(booking.event).select("price ticketTypes").lean();
        booking.ticketType = booking.ticketType || "Standard";
        if (booking.unitPrice === undefined || booking.unitPrice === null) {
            booking.unitPrice = Number(event?.ticketTypes?.find((ticket) => ticket.name === booking.ticketType)?.price ?? event?.price ?? 0);
        }
        await booking.save();
    }

    const bookingsWithoutPasses = await Booking.find({ $or: [{ passes: { $exists: false } }, { passes: { $size: 0 } }] });
    for (const booking of bookingsWithoutPasses) {
        booking.passes = Array.from({ length: booking.quantity }, (_, index) => ({
            ticketCode: crypto.randomBytes(24).toString("hex"),
            seat: booking.seats?.[index] || "",
            usedAt: null
        }));
        await booking.save();
    }
}

if (require.main === module) {
    start().catch((error) => {
        console.error(`Backend startup failed: ${error.message}`);
        process.exitCode = 1;
    });
}

module.exports = { app, start };
