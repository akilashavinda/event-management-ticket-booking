const express = require("express");
const mongoose = require("mongoose");
const Event = require("../models/Event");
const Booking = require("../models/Booking");
const { authenticate, requireRole } = require("../middleware/auth");

const router = express.Router();
const categories = ["Music", "Technology", "Sports", "Business", "Education", "Entertainment", "Other"];
const ticketTypeNames = ["Standard", "VIP", "Early Bird"];
const defaultTicketTypes = (capacity, price) => [
    { name: "Standard", price: Number(price) || 0, capacity: Number(capacity) || 100, sold: 0 },
    { name: "VIP", price: (Number(price) || 0) * 2, capacity: 0, sold: 0 },
    { name: "Early Bird", price: (Number(price) || 0) * 0.8, capacity: 0, sold: 0 }
];
function toPublicEvent(event) {
    const data = event.toObject();
    const replayAt = new Date(data.date).getTime() + 12 * 60 * 60 * 1000;
    const hasPublicReplay = Boolean(data.onlineDetails?.recordingAccess === "public" && ["Online", "Hybrid"].includes(data.eventType) && data.onlineDetails?.recordingUrl && Date.now() > replayAt);
    const recordingSource = hasPublicReplay ? data.onlineDetails?.recordingSource || "" : "";
    delete data.onlineDetails;
    return { ...data, hasPublicReplay, recordingSource };
}
const validateEvent = (values, { partial = false, allowPastDate = false } = {}) => {
    const errors = [];
    for (const field of ["title", "description", "date", "location", "category"]) {
        if (partial && values[field] === undefined) continue;
        const value = values[field];
        if (field === "date") {
            if (!value || Number.isNaN(new Date(value).getTime())) errors.push("Enter a valid event date");
            else if (!allowPastDate && new Date(value) <= new Date()) errors.push("Event date must be in the future");
        } else if (typeof value !== "string" || !value.trim()) errors.push(`${field[0].toUpperCase()}${field.slice(1)} is required`);
        else if (value.length > (field === "description" ? 5000 : field === "title" ? 120 : 200)) errors.push(`${field[0].toUpperCase()}${field.slice(1)} is too long`);
    }
    if (values.category !== undefined && !categories.includes(String(values.category))) errors.push("Choose a valid event category");
    if (values.eventType !== undefined && !["In person", "Online", "Hybrid"].includes(String(values.eventType))) errors.push("Choose a valid event type");
    if (values.onlineDetails !== undefined) {
        const details = values.onlineDetails || {};
        if (details.recordingAccess !== undefined && !["public", "ticket"].includes(String(details.recordingAccess))) errors.push("Choose public access or confirmed-ticket access for the recording");
        for (const key of ["joinUrl", "streamUrl", "recordingUrl"]) {
            const value = String(details[key] || "").trim();
            if (value) {
                try {
                    const url = new URL(value);
                    if (!["https:", "http:"].includes(url.protocol) || !url.hostname || url.username || url.password) errors.push(`Enter a valid ${key === "joinUrl" ? "meeting" : key === "streamUrl" ? "stream" : "recording"} URL`);
                } catch { errors.push(`Enter a valid ${key === "joinUrl" ? "meeting" : key === "streamUrl" ? "stream" : "recording"} URL`); }
            }
        }
        if (details.minimumAttendanceMinutes !== undefined && (!Number.isInteger(Number(details.minimumAttendanceMinutes)) || Number(details.minimumAttendanceMinutes) < 1 || Number(details.minimumAttendanceMinutes) > 360)) errors.push("Certificate attendance must be between 1 and 360 minutes");
    }
    if (values.price !== undefined && (!Number.isFinite(Number(values.price)) || Number(values.price) < 0 || Number(values.price) > 10000000)) errors.push("Ticket price must be between 0 and 10,000,000");
    if (values.image !== undefined && (typeof values.image !== "string" || values.image.length > 2_700_000)) errors.push("Event image must be smaller than 2 MB");
    if (values.capacity !== undefined && (!Number.isInteger(Number(values.capacity)) || Number(values.capacity) < 1 || Number(values.capacity) > 100000)) errors.push("Ticket capacity must be between 1 and 100,000");
    if (values.ticketTypes !== undefined) {
        if (!Array.isArray(values.ticketTypes) || values.ticketTypes.length !== ticketTypeNames.length) errors.push("Configure Standard, VIP, and Early Bird ticket types");
        else {
            const names = values.ticketTypes.map((ticket) => ticket.name);
            if (ticketTypeNames.some((name) => !names.includes(name)) || new Set(names).size !== names.length) errors.push("Each ticket type must be configured exactly once");
            for (const ticket of values.ticketTypes) {
                if (!Number.isFinite(Number(ticket.price)) || Number(ticket.price) < 0 || Number(ticket.price) > 10000000) errors.push(`Enter a valid ${ticket.name} ticket price`);
                if (!Number.isInteger(Number(ticket.capacity)) || Number(ticket.capacity) < 0 || Number(ticket.capacity) > 100000) errors.push(`Enter a valid ${ticket.name} ticket capacity`);
            }
            const tierCapacity = values.ticketTypes.reduce((sum, ticket) => sum + Number(ticket.capacity || 0), 0);
            if (tierCapacity < 1 || tierCapacity > 100000) errors.push("Total ticket capacity must be between 1 and 100,000");
            if (values.capacity !== undefined && Number(values.capacity) !== tierCapacity) errors.push("Total capacity must match the sum of ticket type capacities");
        }
    }
    return errors;
};
const errorResponse = (res, error, message) => {
    if (error.name === "ValidationError" || error.name === "CastError") return res.status(400).json({ message: error.message });
    console.error(message, error);
    return res.status(500).json({ message });
};

router.get("/categories", async (_req, res) => {
    try {
        const counts = await Event.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }]);
        const countMap = new Map(counts.map(({ _id, count }) => [_id, count]));
        res.json(categories.map((name) => ({ name, count: countMap.get(name) || 0 })));
    } catch (error) { errorResponse(res, error, "Failed to load event categories"); }
});

router.get("/organizer/:organizerId", authenticate, requireRole("organizer", "admin"), async (req, res) => {
    try {
        const { organizerId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(organizerId)) return res.status(400).json({ message: "Invalid organizer ID" });
        if (req.user.role !== "admin" && String(req.user._id) !== organizerId) return res.status(403).json({ message: "You can only view your own dashboard" });
        const events = await Event.find({ organizer: organizerId }).sort({ date: 1 }).lean();
        const ids = events.map(({ _id }) => _id);
        const totals = ids.length ? await Booking.aggregate([
            { $match: { event: { $in: ids }, status: "confirmed" } },
            { $group: { _id: "$event", bookingCount: { $sum: 1 }, ticketCount: { $sum: "$quantity" } } }
        ]) : [];
        const lookup = new Map(totals.map((item) => [String(item._id), item]));
        res.json(events.map((event) => ({ ...event, bookingCount: lookup.get(String(event._id))?.bookingCount || 0, ticketCount: lookup.get(String(event._id))?.ticketCount || 0 })));
    } catch (error) { errorResponse(res, error, "Failed to load organizer dashboard"); }
});

router.get("/:id/manage", authenticate, requireRole("organizer", "admin"), async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ message: "Invalid event ID" });
        const event = await Event.findById(req.params.id).populate("organizer", "name email");
        if (!event) return res.status(404).json({ message: "Event not found" });
        if (req.user.role !== "admin" && String(event.organizer?._id || event.organizer) !== String(req.user._id)) return res.status(403).json({ message: "You can only manage your own events" });
        res.json({ event });
    } catch (error) { errorResponse(res, error, "Failed to load event management details"); }
});

router.get("/:id/availability", async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ message: "Invalid event ID" });
        const event = await Event.findById(req.params.id).select("date capacity ticketsSold ticketTypes").lean();
        if (!event) return res.status(404).json({ message: "Event not found" });
        res.set("Cache-Control", "no-store");
        const ticketTypes = (event.ticketTypes || []).map((ticket) => ({ ...ticket, available: Math.max(0, ticket.capacity - ticket.sold) }));
        const bookings = await Booking.find({ event: event._id, status: { $in: ["pending", "confirmed"] } }).select("seats").lean();
        const occupiedSeats = bookings.flatMap((booking) => booking.seats || []);
        res.json({ eventId: String(event._id), date: event.date, capacity: event.capacity, ticketsSold: event.ticketsSold, availableTickets: Math.max(0, event.capacity - event.ticketsSold), ticketTypes, occupiedSeats });
    } catch (error) { errorResponse(res, error, "Failed to load ticket availability"); }
});

router.get("/", async (req, res) => {
    try {
        const { category, location, search, eventType, dateFrom, dateTo, minPrice, maxPrice, sort } = req.query;
        const query = {};
        if (String(req.query.featuredRecordings || "").toLowerCase() === "true") {
            query["onlineDetails.recordingUrl"] = { $ne: "" };
            query["onlineDetails.recordingAccess"] = "public";
            query.eventType = { $in: ["Online", "Hybrid"] };
        }
        if (category) query.category = new RegExp(`^${String(category).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i");
        if (location) query.location = new RegExp(String(location).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
        if (search) {
            const escaped = String(search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            query.$or = [{ title: new RegExp(escaped, "i") }, { category: new RegExp(escaped, "i") }, { location: new RegExp(escaped, "i") }];
        }
        if (eventType && !["In person", "Online", "Hybrid"].includes(String(eventType))) return res.status(400).json({ message: "Choose a valid event type" });
        if (eventType) query.eventType = eventType;
        if (dateFrom || dateTo) {
            query.date = {};
            if (dateFrom && Number.isNaN(new Date(dateFrom).getTime())) return res.status(400).json({ message: "Enter a valid start date" });
            if (dateTo && Number.isNaN(new Date(dateTo).getTime())) return res.status(400).json({ message: "Enter a valid end date" });
            if (dateFrom && dateTo && new Date(dateFrom) > new Date(dateTo)) return res.status(400).json({ message: "Start date must be before end date" });
            if (dateFrom) query.date.$gte = new Date(dateFrom);
            if (dateTo && !Number.isNaN(new Date(dateTo).getTime())) {
                const endDate = new Date(dateTo);
                endDate.setDate(endDate.getDate() + 1);
                query.date.$lt = endDate;
            }
        }
        if (minPrice !== undefined || maxPrice !== undefined) {
            query.price = {};
            if (minPrice !== undefined && (!Number.isFinite(Number(minPrice)) || Number(minPrice) < 0)) return res.status(400).json({ message: "Minimum price must be a non-negative number" });
            if (maxPrice !== undefined && (!Number.isFinite(Number(maxPrice)) || Number(maxPrice) < 0)) return res.status(400).json({ message: "Maximum price must be a non-negative number" });
            if (minPrice !== undefined && maxPrice !== undefined && Number(minPrice) > Number(maxPrice)) return res.status(400).json({ message: "Minimum price cannot exceed maximum price" });
            if (minPrice !== undefined) query.price.$gte = Number(minPrice);
            if (maxPrice !== undefined) query.price.$lte = Number(maxPrice);
        }
        const order = sort === "popular" ? { ticketsSold: -1, createdAt: -1 }
            : sort === "newest" ? { createdAt: -1 }
                : sort === "price" ? { price: 1, date: 1 }
                    : { date: 1 };
        const page = Number.parseInt(req.query.page, 10);
        const pageSize = Math.min(24, Math.max(1, Number.parseInt(req.query.pageSize, 10) || 9));
        if (Number.isInteger(page) && page > 0) {
            const total = await Event.countDocuments(query);
            const events = await Event.find(query).populate("organizer", "name email").sort(order).skip((page - 1) * pageSize).limit(pageSize);
            return res.json({ events: events.map(toPublicEvent), page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) });
        }
        const events = await Event.find(query).populate("organizer", "name email").sort(order).limit(200);
        res.json(events.map(toPublicEvent));
    } catch (error) { errorResponse(res, error, "Failed to load events"); }
});

router.get("/:id", async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ message: "Invalid event ID" });
        const event = await Event.findById(req.params.id).populate("organizer", "name email");
        if (!event) return res.status(404).json({ message: "Event not found" });
        res.json(toPublicEvent(event));
    } catch (error) { errorResponse(res, error, "Failed to load event"); }
});

router.post("/", authenticate, requireRole("organizer", "admin"), async (req, res) => {
    try {
        const requestedCapacity = req.body?.capacity === undefined ? 100 : Number(req.body.capacity);
        const requestedPrice = req.body?.price === undefined ? 0 : Number(req.body.price);
        const ticketTypes = req.body?.ticketTypes || defaultTicketTypes(requestedCapacity, requestedPrice);
        const capacity = ticketTypes.reduce((sum, ticket) => sum + Number(ticket.capacity || 0), 0);
        const price = Math.min(...ticketTypes.filter((ticket) => Number(ticket.capacity) > 0).map((ticket) => Number(ticket.price)));
        const errors = validateEvent({ ...(req.body || {}), capacity, price, ticketTypes });
        if (errors.length) return res.status(400).json({ message: errors[0], errors });
        const event = await Event.create({
            title: req.body.title.trim(),
            description: req.body.description.trim(),
            date: req.body.date,
            location: req.body.location.trim(),
            category: req.body.category,
            eventType: req.body.eventType || "In person",
            onlineDetails: req.body.onlineDetails || {},
            price,
            ticketTypes: ticketTypes.map(({ name, price: tierPrice, capacity: tierCapacity }) => ({ name, price: Number(tierPrice), capacity: Number(tierCapacity), sold: 0 })),
            image: req.body.image || "",
            capacity,
            ticketsSold: 0,
            organizer: req.user._id
        });
        const populated = await event.populate("organizer", "name email");
        res.status(201).json({ message: "Event created successfully", event: populated });
    } catch (error) { errorResponse(res, error, "Failed to create event"); }
});

router.put("/:id", authenticate, requireRole("organizer", "admin"), async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ message: "Invalid event ID" });
        const event = await Event.findById(req.params.id);
        if (!event) return res.status(404).json({ message: "Event not found" });
        if (req.user.role !== "admin" && String(event.organizer) !== String(req.user._id)) return res.status(403).json({ message: "You can only update your own events" });
        const allowed = ["title", "description", "date", "location", "category", "eventType", "image", "onlineDetails"];
        const updates = Object.fromEntries(allowed.filter((key) => req.body?.[key] !== undefined).map((key) => [key, req.body[key]]));
        let ticketTypes;
        if (req.body?.ticketTypes !== undefined) {
            const existingByName = new Map((event.ticketTypes || []).map((ticket) => [ticket.name, ticket]));
            ticketTypes = req.body.ticketTypes.map((ticket) => ({
                name: ticket.name,
                price: Number(ticket.price),
                capacity: Number(ticket.capacity),
                sold: Number(existingByName.get(ticket.name)?.sold || 0)
            }));
            for (const ticket of ticketTypes) {
                if (ticket.capacity < ticket.sold) return res.status(409).json({ message: `${ticket.name} capacity cannot be lower than tickets already sold` });
            }
            updates.ticketTypes = ticketTypes;
            updates.capacity = ticketTypes.reduce((sum, ticket) => sum + ticket.capacity, 0);
            updates.price = Math.min(...ticketTypes.filter((ticket) => ticket.capacity > 0).map((ticket) => ticket.price));
        }
        // Let organizers update replays and other details for completed events;
        // event creation still requires a future date.
        const errors = validateEvent({ ...event.toObject(), ...updates }, { partial: true, allowPastDate: new Date(event.date) <= new Date() });
        if (errors.length) return res.status(400).json({ message: errors[0], errors });
        const set = { ...updates };
        const options = { new: true, runValidators: true };
        const filter = { _id: event._id, ...(req.user.role === "admin" ? {} : { organizer: req.user._id }) };
        if (ticketTypes) {
            const soldGuards = ticketTypes.map((ticket) => ({
                $let: {
                    vars: { current: { $arrayElemAt: [{ $filter: { input: { $ifNull: ["$ticketTypes", []] }, as: "currentTier", cond: { $eq: ["$$currentTier.name", ticket.name] } } }, 0] } },
                    in: { $lte: [{ $ifNull: ["$$current.sold", 0] }, ticket.capacity] }
                }
            }));
            filter.$expr = { $and: soldGuards };
            options.arrayFilters = [];
            for (const [index, ticket] of ticketTypes.entries()) {
                const identifier = `tier${index}`;
                delete set.ticketTypes;
                set[`ticketTypes.$[${identifier}].capacity`] = ticket.capacity;
                set[`ticketTypes.$[${identifier}].price`] = ticket.price;
                options.arrayFilters.push({ [`${identifier}.name`]: ticket.name });
            }
        }
        const updatedEvent = await Event.findOneAndUpdate(filter, { $set: set }, options).populate("organizer", "name email");
        if (!updatedEvent) return res.status(409).json({ message: "Ticket sales changed while you were editing. Refresh the event and try again." });
        res.json({ message: "Event updated successfully", event: updatedEvent });
    } catch (error) { errorResponse(res, error, "Failed to update event"); }
});

router.delete("/:id", authenticate, requireRole("organizer", "admin"), async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ message: "Invalid event ID" });
        const event = await Event.findById(req.params.id);
        if (!event) return res.status(404).json({ message: "Event not found" });
        if (req.user.role !== "admin" && String(event.organizer) !== String(req.user._id)) return res.status(403).json({ message: "You can only delete your own events" });
        const hasBookings = await Booking.exists({ event: event._id });
        if (hasBookings) return res.status(409).json({ message: "This event has booking history and cannot be deleted. Contact support to cancel it safely." });
        const deletedEvent = await Event.findOneAndDelete({
            _id: event._id,
            ...(req.user.role === "admin" ? {} : { organizer: req.user._id }),
            $expr: { $eq: [{ $ifNull: ["$ticketsSold", 0] }, 0] }
        });
        if (!deletedEvent) return res.status(409).json({ message: "Tickets are being booked for this event. Refresh and try again." });
        res.json({ message: "Event deleted" });
    } catch (error) { errorResponse(res, error, "Failed to delete event"); }
});

module.exports = router;
