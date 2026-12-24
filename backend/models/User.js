const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

        email: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            lowercase: true,
            maxlength: 254
        },

        password: {
            type: String,
            required: true,
            select: false
        },

        sessionVersion: {
            type: Number,
            default: 0,
            select: false
        },

        passwordResetTokenHash: {
            type: String,
            select: false
        },

        passwordResetExpiresAt: {
            type: Date,
            select: false
        },

        role: {
            type: String,
            enum: ["customer", "organizer", "admin"],
            default: "customer"
        },

        phone: {
            type: String,
            trim: true,
            default: ""
        },

        avatar: {
            type: String,
            default: ""
        },

        notifications: {
            bookingConfirmation: { type: Boolean, default: true },
            cancellationUpdates: { type: Boolean, default: true },
            eventReminders: { type: Boolean, default: true },
            announcements: { type: Boolean, default: false }
        },

        eventPreferences: {
            categories: { type: [String], default: [] },
            location: { type: String, trim: true, default: "" },
            types: { type: [String], default: [] }
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("User", userSchema);
