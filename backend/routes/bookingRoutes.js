const express = require("express");
const crypto = require("crypto");
const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const Event = require("../models/Event");
const { authenticate } = require("../middleware/auth");

const router = express.Router();
router.use(authenticate);

const validTicketTypes = ["Standard", "VIP", "Early Bird"];
const seatPrefixes = { Standard: "STD", VIP: "VIP", "Early Bird": "EB" };
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function releaseInventory(eventId, ticketType, quantity) {
    await Event.updateOne(
        { _id: eventId },
        { $inc: { ticketsSold: -quantity, "ticketTypes.$[tier].sold": -quantity } },
        { arrayFilters: [{ "tier.name": ticketType }] }
    );
}

async function returnBooking(res, booking, status = 200) {
    await booking.populate([{ path: "event" }, { path: "user", select: "name email" }]);
    return res.status(status).json({ message: "Ticket booking confirmed", booking });
}

router.post("/", async (req, res) => {
    try {
        const eventId = req.body?.event;
        const quantity = Number(req.body?.quantity);
        const ticketType = req.body?.ticketType || "Standard";
        const seats = req.body?.seats;
        const idempotencyKey = String(req.body?.idempotencyKey || "");
        if (!mongoose.Types.ObjectId.isValid(eventId)) return res.status(400).json({ message: "Choose a valid event" });
        if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) return res.status(400).json({ message: "Ticket quantity must be between 1 and 10" });
        if (!validTicketTypes.includes(ticketType)) return res.status(400).json({ message: "Choose a valid ticket type" });
        if (!Array.isArray(seats)) return res.status(400).json({ message: "Select tickets to continue" });
        if (!uuidPattern.test(idempotencyKey)) return res.status(400).json({ message: "Refresh this event and try your booking again" });
        const previousBooking = await Booking.findOne({ idempotencyKey });
        if (previousBooking) {
            if (String(previousBooking.user) !== String(req.user._id) || String(previousBooking.event) !== String(eventId) || previousBooking.ticketType !== ticketType || previousBooking.quantity !== quantity) {
                return res.status(409).json({ message: "This booking request key has already been used" });
            }
            if (previousBooking.status !== "confirmed") return res.status(409).json({ message: "This booking request was already used. Refresh before booking again." });
            return returnBooking(res, previousBooking);
        }
        const event = await Event.findById(eventId);
        if (!event) return res.status(404).json({ message: "Event not found" });
        if (new Date(event.date) <= new Date()) return res.status(400).json({ message: "This event has already taken place" });
        if (String(event.organizer) === String(req.user._id)) return res.status(400).json({ message: "Organizers cannot book their own event" });
        const needsSeats = event.eventType !== "Online";
        if ((needsSeats && (seats.length !== quantity || new Set(seats).size !== seats.length)) || (!needsSeats && seats.length !== 0)) return res.status(400).json({ message: needsSeats ? "Select one different seat for each ticket" : "Online tickets do not require a seat selection" });
        const selectedTier = event.ticketTypes?.find((tier) => tier.name === ticketType);
        if (!selectedTier) return res.status(409).json({ message: "This ticket type is not available for this event" });
        if (needsSeats) {
            const seatPattern = new RegExp(`^${seatPrefixes[ticketType]}-(\\d{6})$`);
            if (seats.some((seat) => typeof seat !== "string" || !seatPattern.test(seat) || Number(seat.slice(-6)) > selectedTier.capacity)) {
                return res.status(400).json({ message: "Choose seats from the selected ticket section" });
            }
        }
        const alreadyOccupied = seats.length ? await Booking.findOne({ event: event._id, status: "confirmed", seats: { $in: seats } }).select("seats").lean() : null;
        if (alreadyOccupied) return res.status(409).json({ message: "One of those seats was just booked. Choose available seats and try again." });
        const enoughInventory = {
            $let: {
                vars: {
                    tier: {
                        $arrayElemAt: [{
                            $filter: {
                                input: { $ifNull: ["$ticketTypes", []] },
                                as: "ticket",
                                cond: { $eq: ["$$ticket.name", ticketType] }
                            }
                        }, 0]
                    }
                },
                in: { $and: [{ $ne: ["$$tier", null] }, { $lte: [{ $add: [{ $ifNull: ["$$tier.sold", 0] }, quantity] }, "$$tier.capacity"] }] }
            }
        };
        const reservedEvent = await Event.findOneAndUpdate(
            {
                _id: event._id,
                date: { $gt: new Date() },
                ticketTypes: { $elemMatch: { name: ticketType } },
                $expr: {
                    $and: [
                        enoughInventory,
                        { $lte: [{ $add: [{ $ifNull: ["$ticketsSold", 0] }, quantity] }, { $ifNull: ["$capacity", 0] }] }
                    ]
                }
            },
            { $inc: { ticketsSold: quantity, "ticketTypes.$[tier].sold": quantity } },
            { new: true, arrayFilters: [{ "tier.name": ticketType }] }
        );
        if (!reservedEvent) {
            const racedBooking = await Booking.findOne({ idempotencyKey });
            if (racedBooking && String(racedBooking.user) === String(req.user._id) && String(racedBooking.event) === String(event._id) && racedBooking.ticketType === ticketType && racedBooking.quantity === quantity && racedBooking.status === "confirmed") {
                return returnBooking(res, racedBooking);
            }
            const latestEvent = await Event.findById(event._id).select("ticketTypes").lean();
            const latestTier = latestEvent?.ticketTypes?.find((tier) => tier.name === ticketType);
            return res.status(409).json({ message: latestTier ? `Only ${Math.max(0, latestTier.capacity - latestTier.sold)} ${ticketType} ticket(s) remain.` : "This ticket type is sold out." });
        }
        const reservedTier = reservedEvent.ticketTypes.find((tier) => tier.name === ticketType);
        let booking;
        try {
            booking = await Booking.create({
                user: req.user._id,
                event: event._id,
                quantity,
                ticketType,
                seats,
                passes: Array.from({ length: quantity }, (_, index) => ({ ticketCode: crypto.randomBytes(24).toString("hex"), seat: seats[index] || "", usedAt: null })),
                unitPrice: reservedTier.price,
                paymentMethod: "free",
                paymentStatus: "not_required",
                idempotencyKey
            });
        } catch (error) {
            await releaseInventory(event._id, ticketType, quantity);
            if (error.code === 11000) {
                const racedBooking = await Booking.findOne({ idempotencyKey });
                if (racedBooking && String(racedBooking.user) === String(req.user._id) && String(racedBooking.event) === String(event._id) && racedBooking.ticketType === ticketType && racedBooking.quantity === quantity) {
                    return returnBooking(res, racedBooking);
                }
                if (error.keyPattern?.seats) return res.status(409).json({ message: "One of those seats was just booked. Choose available seats and try again." });
                return res.status(409).json({ message: "This ticket request was already processed" });
            }
            throw error;
        }
        return returnBooking(res, booking, 201);
    } catch (error) {
        if (error.name === "ValidationError" || error.name === "CastError") return res.status(400).json({ message: error.message });
        console.error("Failed to create booking", error);
        res.status(500).json({ message: "Failed to book ticket" });
    }
});

router.get("/user/:userId", async (req, res) => {
    try {
        const { userId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(userId)) return res.status(400).json({ message: "Invalid user ID" });
        if (String(req.user._id) !== userId && req.user.role !== "admin") return res.status(403).json({ message: "You can only view your own bookings" });
        const bookings = await Booking.find({ user: userId, status: "confirmed" }).populate("event").populate("user", "name email").sort({ bookingDate: -1 });
        res.json(bookings);
    } catch (error) {
        console.error("Failed to load bookings", error);
        res.status(500).json({ message: "Failed to load bookings" });
    }
});

router.delete("/:bookingId", async (req, res) => {
    try {
        const { bookingId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(bookingId)) return res.status(400).json({ message: "Invalid booking ID" });
        const booking = await Booking.findById(bookingId);
        if (!booking) return res.status(404).json({ message: "Booking not found" });
        if (String(booking.user) !== String(req.user._id) && req.user.role !== "admin") return res.status(403).json({ message: "You can only cancel your own bookings" });
        if (booking.status === "cancelled") return res.status(400).json({ message: "Booking is already cancelled" });
        if (booking.paymentStatus === "paid") return res.status(409).json({ message: "Online refunds are not automated yet. Contact the event organizer before cancelling this paid ticket." });
        if (booking.passes?.some((pass) => pass.usedAt)) return res.status(409).json({ message: "A checked-in ticket cannot be cancelled" });
        const event = await Event.findById(booking.event);
        if (event && new Date(event.date) <= new Date()) return res.status(400).json({ message: "Past event bookings cannot be cancelled" });
        const cancelled = await Booking.findOneAndUpdate(
            { _id: booking._id, status: "confirmed", ...(req.user.role === "admin" ? {} : { user: req.user._id }) },
            { $set: { status: "cancelled" } },
            { new: true }
        );
        if (!cancelled) return res.status(409).json({ message: "Booking was already updated" });
        if (event) await releaseInventory(event._id, cancelled.ticketType || "Standard", cancelled.quantity);
        res.json({ message: "Booking cancelled successfully", booking: cancelled });
    } catch (error) {
        console.error("Failed to cancel booking", error);
        res.status(500).json({ message: "Failed to cancel booking" });
    }
});

router.post("/check-in", async (req, res) => {
    try {
        const { eventId, ticketCode } = req.body || {};
        if (!mongoose.Types.ObjectId.isValid(eventId) || typeof ticketCode !== "string" || !/^[a-f0-9]{48}$/i.test(ticketCode)) {
            return res.status(400).json({ message: "Scan a valid EventHub ticket QR code" });
        }
        const event = await Event.findById(eventId).select("title date organizer");
        if (!event) return res.status(404).json({ message: "Event not found" });
        if (req.user.role !== "admin" && String(event.organizer) !== String(req.user._id)) {
            return res.status(403).json({ message: "You can only check in tickets for your own events" });
        }
        const booking = await Booking.findOneAndUpdate(
            { event: event._id, status: "confirmed", passes: { $elemMatch: { ticketCode, usedAt: null } } },
            { $set: { "passes.$.usedAt": new Date() } },
            { new: true }
        ).populate("user", "name email");
        if (booking) {
            const pass = booking.passes.find((entry) => entry.ticketCode === ticketCode);
            return res.json({ valid: true, message: "Ticket accepted. Check-in complete.", ticket: { event: event.title, attendee: booking.user?.name || booking.user?.email || "Attendee", type: booking.ticketType, seat: pass?.seat || "Unassigned", usedAt: pass?.usedAt } });
        }
        const previous = await Booking.findOne({ event: event._id, "passes.ticketCode": ticketCode }).select("status ticketType user passes").populate("user", "name email");
        if (previous?.status === "confirmed") return res.status(409).json({ valid: false, message: "This ticket has already been used", ticket: { event: event.title, attendee: previous.user?.name || previous.user?.email || "Attendee", type: previous.ticketType, seat: previous.passes.find((entry) => entry.ticketCode === ticketCode)?.seat || "Unassigned" } });
        return res.status(404).json({ valid: false, message: "This ticket is invalid or has been cancelled" });
    } catch (error) {
        console.error("Failed to validate ticket", error);
        return res.status(500).json({ message: "Unable to validate this ticket" });
    }
});

module.exports = router;
