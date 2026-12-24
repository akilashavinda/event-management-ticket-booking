const mongoose = require("mongoose");

const onlineMessageSchema = new mongoose.Schema({
    event: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    kind: { type: String, enum: ["chat", "question"], required: true },
    text: { type: String, required: true, trim: true, maxlength: 1200 },
    answer: { type: String, trim: true, maxlength: 1200, default: "" },
    answeredAt: { type: Date, default: null }
}, { timestamps: true });

onlineMessageSchema.index({ event: 1, kind: 1, createdAt: -1 });

module.exports = mongoose.model("OnlineMessage", onlineMessageSchema);
