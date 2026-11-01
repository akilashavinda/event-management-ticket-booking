const crypto = require("crypto");
const express = require("express");
const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const Event = require("../models/Event");
const { authenticate } = require("../middleware/auth");

const router = express.Router();
const seatPrefixes = { Standard: "STD", VIP: "VIP", "Early Bird": "EB" };
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const md5 = (value) => crypto.createHash("md5").update(String(value)).digest("hex").toUpperCase();
const amountText = (value) => Number(value).toFixed(2);

async function releaseInventory(eventId, ticketType, quantity) {
    await Event.updateOne(
        { _id: eventId },
        { $inc: { ticketsSold: -quantity, "ticketTypes.$[tier].sold": -quantity } },
        { arrayFilters: [{ "tier.name": ticketType }] }
    );
}

async function expirePendingPayments() {
    const now = new Date();
    const expired = await Booking.find({ status: "pending", paymentExpiresAt: { $lte: now } }).select("_id event ticketType quantity").lean();
    for (const booking of expired) {
        const updated = await Booking.findOneAndUpdate(
            { _id: booking._id, status: "pending", paymentExpiresAt: { $lte: now } },
            { $set: { status: "cancelled", paymentStatus: "expired" } },
            { new: true }
        );
        if (updated) await releaseInventory(booking.event, booking.ticketType || "Standard", booking.quantity);
    }
}

function paymentConfiguration() {
    const merchantId = String(process.env.PAYHERE_MERCHANT_ID || "").trim();
    const merchantSecret = String(process.env.PAYHERE_MERCHANT_SECRET || "").trim();
    const notifyUrl = String(process.env.PAYHERE_NOTIFY_URL || "").trim();
    const clientUrl = String(process.env.CLIENT_URL || "http://localhost:5173").replace(/\/$/, "");
    const sandbox = String(process.env.PAYHERE_SANDBOX || "true").toLowerCase() !== "false";
    return { merchantId, merchantSecret, notifyUrl, clientUrl, sandbox, configured: Boolean(merchantId && merchantSecret && notifyUrl) };
}

function makeCheckoutFields({ booking, event, buyer, config }) {
    const orderId = booking.paymentOrderId;
    const amount = amountText(Number(booking.unitPrice) * Number(booking.quantity));
    const currency = "LKR";
    const hashedSecret = md5(config.merchantSecret);
    const hash = md5(`${config.merchantId}${orderId}${amount}${currency}${hashedSecret}`);
    const returnUrl = new URL("/", config.clientUrl);
    returnUrl.searchParams.set("page", "payment-result");
    returnUrl.searchParams.set("orderId", orderId);
    const cancelUrl = new URL(returnUrl.toString());
    cancelUrl.searchParams.set("outcome", "cancelled");
    const [firstName, ...lastParts] = String(buyer.name).trim().split(/\s+/);
    return {
        actionUrl: config.sandbox ? "https://sandbox.payhere.lk/pay/checkout" : "https://www.payhere.lk/pay/checkout",
        fields: {
            merchant_id: config.merchantId,
            return_url: returnUrl.toString(),
            cancel_url: cancelUrl.toString(),
            notify_url: config.notifyUrl,
            first_name: firstName || "Attendee",
            last_name: lastParts.join(" ") || firstName || "Attendee",
            email: String(buyer.email).trim(),
            phone: String(buyer.phone).trim(),
            address: String(buyer.address).trim(),
            city: String(buyer.city).trim(),
            country: "Sri Lanka",
            order_id: orderId,
            items: `${event.title} - ${booking.ticketType} x ${booking.quantity}`.slice(0, 255),
            currency,
            amount,
            hash
        }
    };
}

router.get("/config", (_req, res) => {
    const config = paymentConfiguration();
    res.json({ onlinePaymentsAvailable: config.configured, provider: config.configured ? "PayHere" : "" });
});

router.post("/checkout", authenticate, async (req, res) => {
    try {
        await expirePendingPayments();
        const config = paymentConfiguration();
        if (!config.configured) return res.status(503).json({ message: "PayHere is not configured. Add the merchant ID, merchant secret, and public notify URL to backend/.env." });
        const eventId = req.body?.event;
        const quantity = Number(req.body?.quantity);
        const ticketType = String(req.body?.ticketType || "Standard");
        const seats = req.body?.seats;
        const idempotencyKey = String(req.body?.idempotencyKey || "");
        const buyer = req.body?.buyer || {};
        if (!mongoose.Types.ObjectId.isValid(eventId)) return res.status(400).json({ message: "Choose a valid event" });
        if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) return res.status(400).json({ message: "Ticket quantity must be between 1 and 10" });
        if (!seatPrefixes[ticketType]) return res.status(400).json({ message: "Choose a valid ticket type" });
        if (!Array.isArray(seats) || !uuidPattern.test(idempotencyKey)) return res.status(400).json({ message: "Refresh the event and select your tickets again" });
        for (const [key, max] of [["name", 100], ["email", 254], ["phone", 32], ["address", 200], ["city", 100]]) {
            const value = String(buyer[key] || "").trim();
            if (!value || value.length > max) return res.status(400).json({ message: `Enter a valid billing ${key}` });
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(buyer.email).trim())) return res.status(400).json({ message: "Enter a valid billing email" });

        const previous = await Booking.findOne({ idempotencyKey });
        if (previous) {
            if (String(previous.user) !== String(req.user._id) || String(previous.event) !== String(eventId) || previous.ticketType !== ticketType || previous.quantity !== quantity) return res.status(409).json({ message: "This checkout request key has already been used" });
            if (previous.paymentStatus === "paid" && previous.status === "confirmed") return res.json({ alreadyPaid: true, orderId: previous.paymentOrderId });
            if (previous.status !== "pending" || new Date(previous.paymentExpiresAt) <= new Date()) return res.status(409).json({ message: "This payment session has expired. Refresh and try again." });
            const event = await Event.findById(previous.event).select("title");
            return res.json(makeCheckoutFields({ booking: previous, event, buyer, config }));
        }

        const event = await Event.findById(eventId);
        if (!event) return res.status(404).json({ message: "Event not found" });
        if (new Date(event.date) <= new Date()) return res.status(400).json({ message: "This event has already taken place" });
        if (String(event.organizer) === String(req.user._id)) return res.status(400).json({ message: "Organizers cannot book their own event" });
        const tier = event.ticketTypes?.find((item) => item.name === ticketType);
        if (!tier || Number(tier.price || 0) <= 0) return res.status(400).json({ message: "Choose a paid ticket to use online checkout" });
        const needsSeats = event.eventType !== "Online";
        if ((needsSeats && (seats.length !== quantity || new Set(seats).size !== seats.length)) || (!needsSeats && seats.length !== 0)) return res.status(400).json({ message: needsSeats ? "Select one different seat for each ticket" : "Online tickets do not require a seat selection" });
        if (needsSeats) {
            const seatPattern = new RegExp(`^${seatPrefixes[ticketType]}-(\\d{6})$`);
            if (seats.some((seat) => typeof seat !== "string" || !seatPattern.test(seat) || Number(seat.slice(-6)) > tier.capacity)) return res.status(400).json({ message: "Choose seats from the selected ticket section" });
        }
        const occupied = seats.length ? await Booking.findOne({ event: event._id, status: { $in: ["pending", "confirmed"] }, seats: { $in: seats } }).select("_id").lean() : null;
        if (occupied) return res.status(409).json({ message: "One of those seats is already reserved. Choose available seats and try again." });

        const quantityExpr = {
            $let: {
                vars: { tier: { $arrayElemAt: [{ $filter: { input: { $ifNull: ["$ticketTypes", []] }, as: "ticket", cond: { $eq: ["$$ticket.name", ticketType] } } }, 0] } },
                in: { $and: [{ $ne: ["$$tier", null] }, { $lte: [{ $add: [{ $ifNull: ["$$tier.sold", 0] }, quantity] }, "$$tier.capacity"] }] }
            }
        };
        const reserved = await Event.findOneAndUpdate(
            { _id: event._id, date: { $gt: new Date() }, ticketTypes: { $elemMatch: { name: ticketType } }, $expr: { $and: [quantityExpr, { $lte: [{ $add: [{ $ifNull: ["$ticketsSold", 0] }, quantity] }, { $ifNull: ["$capacity", 0] }] }] } },
            { $inc: { ticketsSold: quantity, "ticketTypes.$[tier].sold": quantity } },
            { new: true, arrayFilters: [{ "tier.name": ticketType }] }
        );
        if (!reserved) return res.status(409).json({ message: "There are not enough tickets left in that tier. Refresh availability and try again." });
        const reservedTier = reserved.ticketTypes.find((item) => item.name === ticketType);
        const orderId = `EH-${Date.now()}-${crypto.randomBytes(6).toString("hex").toUpperCase()}`;
        let booking;
        try {
            booking = await Booking.create({
                user: req.user._id,
                event: event._id,
                quantity,
                ticketType,
                seats,
                unitPrice: reservedTier.price,
                status: "pending",
                paymentMethod: "payhere",
                paymentStatus: "pending",
                paymentOrderId: orderId,
                paymentExpiresAt: new Date(Date.now() + 30 * 60 * 1000),
                idempotencyKey
            });
        } catch (error) {
            await releaseInventory(event._id, ticketType, quantity);
            if (error.code === 11000) return res.status(409).json({ message: "One of those seats or this payment request was just reserved. Refresh and try again." });
            throw error;
        }
        res.status(201).json(makeCheckoutFields({ booking, event, buyer, config }));
    } catch (error) {
        console.error("Failed to start PayHere checkout", error);
        res.status(500).json({ message: "Unable to start online payment" });
    }
});

router.post("/payhere/notify", async (req, res) => {
    try {
        const config = paymentConfiguration();
        const data = req.body || {};
        if (!config.configured || String(data.merchant_id || "") !== config.merchantId) return res.status(400).send("Invalid merchant");
        const localSignature = md5(`${data.merchant_id}${data.order_id}${data.payhere_amount}${data.payhere_currency}${data.status_code}${md5(config.merchantSecret)}`);
        if (localSignature !== String(data.md5sig || "").toUpperCase()) return res.status(400).send("Invalid payment signature");
        const booking = await Booking.findOne({ paymentOrderId: String(data.order_id || "") }).select("+idempotencyKey");
        if (!booking) return res.status(404).send("Payment order not found");
        if (Number(data.status_code) === 2) {
            const expectedAmount = amountText(Number(booking.unitPrice) * Number(booking.quantity));
            if (String(data.payhere_currency) !== "LKR" || amountText(data.payhere_amount) !== expectedAmount) return res.status(400).send("Payment amount mismatch");
            if (booking.paymentStatus === "paid" && booking.status === "confirmed") return res.status(200).send("OK");
            if (booking.status !== "pending") return res.status(409).send("This reservation expired before payment confirmation");
            booking.status = "confirmed";
            booking.paymentStatus = "paid";
            booking.paymentId = String(data.payment_id || "").slice(0, 100);
            booking.paymentGatewayMethod = String(data.method || "").slice(0, 40);
            booking.paymentExpiresAt = null;
            booking.passes = Array.from({ length: booking.quantity }, (_, index) => ({ ticketCode: crypto.randomBytes(24).toString("hex"), seat: booking.seats?.[index] || "", usedAt: null }));
            await booking.save();
            return res.status(200).send("OK");
        }
        if (Number(data.status_code) !== 0 && booking.status === "pending") {
            const failed = await Booking.findOneAndUpdate({ _id: booking._id, status: "pending" }, { $set: { status: "cancelled", paymentStatus: "failed", paymentExpiresAt: null } }, { new: true });
            if (failed) await releaseInventory(failed.event, failed.ticketType, failed.quantity);
        }
        return res.status(200).send("OK");
    } catch (error) {
        console.error("Failed to process PayHere notification", error);
        res.status(500).send("Unable to process payment notification");
    }
});

router.get("/orders/:orderId", authenticate, async (req, res) => {
    try {
        const booking = await Booking.findOne({ paymentOrderId: String(req.params.orderId || "") }).select("user event status paymentStatus paymentMethod paymentExpiresAt quantity ticketType unitPrice").populate("event", "title");
        if (!booking) return res.status(404).json({ message: "Payment order not found" });
        if (String(booking.user) !== String(req.user._id) && req.user.role !== "admin") return res.status(403).json({ message: "You can only view your own payment status" });
        res.set("Cache-Control", "no-store");
        res.json({ orderId: req.params.orderId, status: booking.status, paymentStatus: booking.paymentStatus, event: booking.event?.title, total: Number(booking.unitPrice) * Number(booking.quantity) });
    } catch (error) {
        console.error("Failed to load payment status", error);
        res.status(500).json({ message: "Unable to load payment status" });
    }
});

router.expirePendingPayments = expirePendingPayments;
module.exports = router;
