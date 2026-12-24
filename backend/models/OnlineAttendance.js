const mongoose = require("mongoose");

const onlineAttendanceSchema = new mongoose.Schema({
    event: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: "Booking", required: true },
    firstJoinedAt: { type: Date, required: true, default: Date.now },
    lastHeartbeatAt: { type: Date, required: true, default: Date.now },
    totalSeconds: { type: Number, min: 0, default: 0 },
    certificateCode: { type: String, default: undefined },
    certificateIssuedAt: { type: Date, default: null }
}, { timestamps: true });

onlineAttendanceSchema.index({ event: 1, user: 1 }, { unique: true });
onlineAttendanceSchema.index({ certificateCode: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model("OnlineAttendance", onlineAttendanceSchema);
