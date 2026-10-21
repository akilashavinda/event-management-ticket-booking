const express = require("express");
const Event = require("../models/Event");
const Booking = require("../models/Booking");
const mongoose = require("mongoose");

const router = express.Router();

// Create a new event
router.post("/", async (req, res) => {
    try {
        const {
            title,
            description,
            date,
            location,
            category,
            image,
            organizer
        } = req.body;

        const event = new Event({
            title,
            description,
            date,
            location,
            category,
            image,
            organizer
        });

        await event.save();

        res.status(201).json({
            message: "Event created successfully",
            event
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to create event",
            error: error.message
        });
    }
});

// Get all events
router.get("/", async (req, res) => {
    try {
        const events = await Event.find()
            .populate("organizer", "name email");

        res.status(200).json(events);

    } catch (error) {
        res.status(500).json({
            message: "Failed to get events",
            error: error.message
        });
    }
});

// Get an organizer's events with confirmed booking totals
router.get("/organizer/:organizerId", async (req, res) => {
    try {
        const { organizerId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(organizerId)) {
            return res.status(400).json({ message: "Invalid organizer ID" });
        }

        const events = await Event.find({ organizer: organizerId })
            .sort({ date: 1 })
            .lean();
        const eventIds = events.map((event) => event._id);
        const bookingTotals = eventIds.length
            ? await Booking.aggregate([
                { $match: { event: { $in: eventIds }, status: "confirmed" } },
                {
                    $group: {
                        _id: "$event",
                        bookingCount: { $sum: 1 },
                        ticketCount: { $sum: "$quantity" }
                    }
                }
            ])
            : [];
        const totalsByEvent = new Map(bookingTotals.map((item) => [String(item._id), item]));

        res.status(200).json(events.map((event) => {
            const totals = totalsByEvent.get(String(event._id));
            return {
                ...event,
                bookingCount: totals?.bookingCount || 0,
                ticketCount: totals?.ticketCount || 0
            };
        }));
    } catch (error) {
        res.status(500).json({
            message: "Failed to load organizer dashboard",
            error: error.message
        });
    }
});

// Get one event
router.get("/:id", async (req, res) => {
    try {
        const event = await Event.findById(req.params.id)
            .populate("organizer", "name email");

        if (!event) {
            return res.status(404).json({
                message: "Event not found"
            });
        }

        res.status(200).json(event);

    } catch (error) {
        res.status(500).json({
            message: "Failed to get event",
            error: error.message
        });
    }
});

// Update event
router.put("/:id", async (req, res) => {
    try {
        const event = await Event.findByIdAndUpdate(
            req.params.id,
            req.body,
            {
                new: true,
                runValidators: true
            }
        );

        if (!event) {
            return res.status(404).json({
                message: "Event not found"
            });
        }

        res.status(200).json({
            message: "Event updated successfully",
            event
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to update event",
            error: error.message
        });
    }
});

// Delete event
router.delete("/:id", async (req, res) => {
    try {
        const event = await Event.findByIdAndDelete(req.params.id);

        if (!event) {
            return res.status(404).json({
                message: "Event not found"
            });
        }

        res.status(200).json({
            message: "Event deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to delete event",
            error: error.message
        });
    }
});

module.exports = router;
