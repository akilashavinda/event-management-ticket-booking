const mongoose = require("mongoose");

const ticketTypeSchema = new mongoose.Schema({
    name: { type: String, enum: ["Standard", "VIP", "Early Bird"], required: true },
    price: { type: Number, min: 0, max: 10000000, required: true },
    capacity: { type: Number, min: 0, max: 100000, required: true },
    sold: { type: Number, min: 0, default: 0 }
}, { _id: false });

const eventSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 120
        },

        description: {
            type: String,
            required: true,
            maxlength: 5000
        },

        date: {
            type: Date,
            required: true
        },

        location: {
            type: String,
            required: true,
            maxlength: 200
        },

        category: {
            type: String,
            required: true
        },

        eventType: {
            type: String,
            enum: ["In person", "Online", "Hybrid"],
            default: "In person"
        },

        onlineDetails: {
            joinUrl: { type: String, trim: true, maxlength: 1000, default: "" },
            streamUrl: { type: String, trim: true, maxlength: 1000, default: "" },
            recordingUrl: { type: String, trim: true, maxlength: 1000, default: "" },
            recordingSource: { type: String, trim: true, maxlength: 160, default: "" },
            recordingAccess: { type: String, enum: ["public", "ticket"], default: "ticket" },
            minimumAttendanceMinutes: { type: Number, min: 1, max: 360, default: 5 },
            reminder24hSent: { type: Boolean, default: false },
            reminder1hSent: { type: Boolean, default: false }
        },

        price: {
            type: Number,
            min: 0,
            max: 10000000,
            default: 0
        },

        ticketTypes: {
            type: [ticketTypeSchema],
            default: []
        },

        isFeatured: {
            type: Boolean,
            default: false
        },

        image: {
            type: String,
            default: "",
            maxlength: 2700000
        },

        capacity: {
            type: Number,
            required: true,
            min: 1,
            max: 100000,
            default: 100
        },

        ticketsSold: {
            type: Number,
            min: 0,
            default: 0
        },

        organizer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: false,
            default: null
        }
    },
    {
        timestamps: true
    }
);

eventSchema.index({ date: 1 });
eventSchema.index({ organizer: 1, date: 1 });
eventSchema.index({ eventType: 1, date: 1 });
eventSchema.index({ price: 1, date: 1 });
eventSchema.index({ ticketsSold: -1, createdAt: -1 });
eventSchema.virtual("availableTickets").get(function () {
    return Math.max(0, this.capacity - this.ticketsSold);
});
ticketTypeSchema.virtual("available").get(function () { return Math.max(0, this.capacity - this.sold); });
eventSchema.set("toJSON", { virtuals: true });
eventSchema.set("toObject", { virtuals: true });

module.exports = mongoose.model("Event", eventSchema);
