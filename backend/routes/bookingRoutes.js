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

module.exports = router;