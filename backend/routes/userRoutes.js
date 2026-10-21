const express = require("express");
const bcrypt = require("bcrypt");
const User = require("../models/User");
const Booking = require("../models/Booking");
const Event = require("../models/Event");
const mongoose = require("mongoose");

const router = express.Router();

const publicUser = (user) => ({
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
    phone: user.phone || "",
    avatar: user.avatar || "",
    notifications: user.notifications,
    eventPreferences: user.eventPreferences
});

// Register a new user
router.post("/register", async (req, res) => {
    try {
        const { name, email, password, role } = req.body;

        // Hash the password
        const hashedPassword = await bcrypt.hash(password, 10);

        const user = new User({
            name,
            email,
            password: hashedPassword,
            role
        });

        await user.save();

        res.status(201).json({
            message: "User registered successfully",
            user: publicUser(user)
        });

    } catch (error) {
        res.status(500).json({
            message: "Registration failed",
            error: error.message
        });
    }
});
// Login user
router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        // Find user by email
        const user = await User.findOne({ email });

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // Compare entered password with hashed password
        const isPasswordCorrect = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordCorrect) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        res.status(200).json({
            message: "Login successful",
            user: publicUser(user)
        });

    } catch (error) {
        res.status(500).json({
            message: "Login failed",
            error: error.message
        });
    }
});

// Update profile and saved preferences.
router.put("/:userId/settings", async (req, res) => {
    try {
        const { userId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({ message: "Invalid user ID" });
        }

        const user = await User.findById(userId);
        if (!user) return res.status(404).json({ message: "User not found" });

        const { name, email, phone, avatar, notifications, eventPreferences } = req.body;
        if (name !== undefined) {
            const normalizedName = String(name).trim();
            if (!normalizedName || normalizedName.length > 100) {
                return res.status(400).json({ message: "Name must be between 1 and 100 characters" });
            }
            user.name = normalizedName;
        }
        if (email !== undefined) {
            const normalizedEmail = String(email).trim().toLowerCase();
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
                return res.status(400).json({ message: "Enter a valid email address" });
            }
            const existingUser = await User.findOne({ email: normalizedEmail, _id: { $ne: userId } });
            if (existingUser) return res.status(409).json({ message: "That email address is already in use" });
            user.email = normalizedEmail;
        }
        if (phone !== undefined) user.phone = String(phone).trim().slice(0, 40);
        if (avatar !== undefined) {
            const image = String(avatar);
            if (image.length > 2_700_000) return res.status(413).json({ message: "Profile image must be smaller than 2 MB" });
            user.avatar = image;
        }
        if (notifications && typeof notifications === "object") {
            for (const key of ["bookingConfirmation", "cancellationUpdates", "eventReminders", "announcements"]) {
                if (typeof notifications[key] === "boolean") user.notifications[key] = notifications[key];
            }
        }
        if (eventPreferences && typeof eventPreferences === "object") {
            if (Array.isArray(eventPreferences.categories)) user.eventPreferences.categories = eventPreferences.categories.map(String).slice(0, 20);
            if (Array.isArray(eventPreferences.types)) user.eventPreferences.types = eventPreferences.types.map(String).slice(0, 20);
            if (eventPreferences.location !== undefined) user.eventPreferences.location = String(eventPreferences.location).trim().slice(0, 100);
        }

        await user.save();
        res.status(200).json({ message: "Settings saved", user: publicUser(user) });
    } catch (error) {
        res.status(500).json({ message: "Failed to save settings", error: error.message });
    }
});

// Verify the current password before changing it.
router.post("/:userId/change-password", async (req, res) => {
    try {
        const { userId } = req.params;
        const { currentPassword, newPassword } = req.body;
        if (!mongoose.Types.ObjectId.isValid(userId)) return res.status(400).json({ message: "Invalid user ID" });
        if (typeof newPassword !== "string" || newPassword.length < 8) {
            return res.status(400).json({ message: "New password must be at least 8 characters" });
        }
        const user = await User.findById(userId);
        if (!user) return res.status(404).json({ message: "User not found" });
        if (!await bcrypt.compare(String(currentPassword || ""), user.password)) {
            return res.status(401).json({ message: "Current password is incorrect" });
        }
        user.password = await bcrypt.hash(newPassword, 10);
        await user.save();
        res.status(200).json({ message: "Password updated successfully" });
    } catch (error) {
        res.status(500).json({ message: "Failed to update password", error: error.message });
    }
});

// Delete the account after password confirmation; retain hosted events and clear their organizer reference.
router.delete("/:userId", async (req, res) => {
    try {
        const { userId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(userId)) return res.status(400).json({ message: "Invalid user ID" });
        const user = await User.findById(userId);
        if (!user) return res.status(404).json({ message: "User not found" });
        if (!await bcrypt.compare(String(req.body?.password || ""), user.password)) {
            return res.status(401).json({ message: "Password is incorrect" });
        }

        await Booking.deleteMany({ user: userId });
        await Event.updateMany({ organizer: userId }, { $unset: { organizer: 1 } });
        await user.deleteOne();
        res.status(200).json({ message: "Account deleted" });
    } catch (error) {
        res.status(500).json({ message: "Failed to delete account", error: error.message });
    }
});

module.exports = router;
