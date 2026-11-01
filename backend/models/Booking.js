const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        event: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Event",
            required: true
        },

        quantity: {
            type: Number,
            required: true,
            min: 1,
            max: 10
        },

        ticketType: {
            type: String,
            enum: ["Standard", "VIP", "Early Bird"],
            default: "Standard"
        },

        seats: {
            type: [{ type: String, trim: true, maxlength: 16 }],
            default: []
        },

        passes: {
            type: [{
                ticketCode: { type: String, required: true, trim: true },
                seat: { type: String, trim: true, default: "" },
                usedAt: { type: Date, default: null }
            }],
            default: []
        },

        unitPrice: {
            type: Number,
            min: 0,
            default: 0
        },

        idempotencyKey: {
            type: String,
            select: false
        },

        bookingDate: {
            type: Date,
            default: Date.now
        },

        status: {
            type: String,
            enum: ["pending", "confirmed", "cancelled"],
            default: "confirmed"
        },

        paymentMethod: { type: String, enum: ["free", "payhere"], default: "free" },
        paymentGatewayMethod: { type: String, trim: true, maxlength: 40, default: "" },
        paymentStatus: { type: String, enum: ["not_required", "pending", "paid", "failed", "expired"], default: "not_required" },
        paymentOrderId: { type: String, trim: true, select: false },
        paymentId: { type: String, trim: true, default: "" },
        paymentExpiresAt: { type: Date, default: null },

        onlineReminders: {
            dayBeforeSent: { type: Boolean, default: false },
            hourBeforeSent: { type: Boolean, default: false }
        }
    },
    {
        timestamps: true
    }
);

bookingSchema.index({ user: 1, bookingDate: -1 });
bookingSchema.index({ event: 1, status: 1 });
bookingSchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });
bookingSchema.index({ event: 1, seats: 1 }, { unique: true, partialFilterExpression: { status: { $in: ["pending", "confirmed"] }, "seats.0": { $exists: true } } });
bookingSchema.index({ "passes.ticketCode": 1 }, { unique: true, sparse: true });

module.exports = mongoose.model("Booking", bookingSchema);
