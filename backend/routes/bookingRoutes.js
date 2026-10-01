const express = require("express");
const Booking = require("../models/Booking");

const router = express.Router();

// Create a new booking
router.post("/", async (req, res) => {
    try {
        const {
            user,
            event,
            quantity
        } = req.body;

        const booking = new Booking({
            user,
            event,
            quantity
        });

        await booking.save();

        res.status(201).json({
            message: "Ticket booked successfully",
            booking
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to book ticket",
            error: error.message
        });
    }
});

// Get bookings for a user
router.get("/user/:userId", async (req, res) => {
    try {
        const bookings = await Booking.find({
            user: req.params.userId
        })
            .populate("event")
            .populate("user", "name email");

        res.status(200).json(bookings);

    } catch (error) {
        res.status(500).json({
            message: "Failed to get bookings",
            error: error.message
        });
    }
});

// Cancel a booking
router.delete("/:bookingId", async (req, res) => {
    try {
        const booking = await Booking.findById(
            req.params.bookingId
        );

        if (!booking) {
            return res.status(404).json({
                message: "Booking not found"
            });
        }

        if (booking.status === "cancelled") {
            return res.status(400).json({
                message: "Booking is already cancelled"
            });
        }

        booking.status = "cancelled";

        await booking.save();

        res.status(200).json({
            message: "Booking cancelled successfully",
            booking
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to cancel booking",
            error: error.message
        });
    }
});

module.exports = router;