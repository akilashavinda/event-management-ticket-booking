const express = require("express");
const mongoose = require("mongoose");
const crypto = require("crypto");
const Event = require("../models/Event");
const Booking = require("../models/Booking");
const OnlineMessage = require("../models/OnlineMessage");
const OnlineAttendance = require("../models/OnlineAttendance");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

// Publicly featured recordings link to published video content. Event rooms
// and organizer recordings continue to require a confirmed booking.
router.get("/:eventId/public-recording", async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.eventId)) return res.status(404).json({ message: "Recording not found" });
        const event = await Event.findById(req.params.eventId).select("title description date location category image eventType onlineDetails.recordingUrl onlineDetails.recordingSource onlineDetails.recordingAccess onlineDetails.minimumAttendanceMinutes");
        const isPast = event && Date.now() > new Date(event.date).getTime() + 12 * 60 * 60 * 1000;
        if (!event || event.onlineDetails?.recordingAccess !== "public" || !["Online", "Hybrid"].includes(event.eventType) || !isPast || !event.onlineDetails?.recordingUrl) {
            return res.status(404).json({ message: "Recording not found" });
        }
        res.set("Cache-Control", "no-store");
        res.json({
            event: { _id: event._id, title: event.title, description: event.description, date: event.date, location: event.location, category: event.category, image: event.image, eventType: event.eventType, onlineDetails: { recordingUrl: event.onlineDetails.recordingUrl, recordingSource: event.onlineDetails.recordingSource || "", recordingAccess: "public", minimumAttendanceMinutes: event.onlineDetails.minimumAttendanceMinutes || 1 } },
            canJoin: false,
            canWatchRecording: true,
            isOrganizer: false,
            isPublicRecording: true,
            attendanceSeconds: 0,
            certificateCode: "",
            certificateIssuedAt: null
        });
    } catch (error) {
        console.error("Failed to open featured recording", error);
        res.status(500).json({ message: "Unable to open this recording" });
    }
});

router.use(authenticate);

async function getOnlineEvent(eventId) {
    if (!mongoose.Types.ObjectId.isValid(eventId)) return null;
    const event = await Event.findById(eventId);
    return event && ["Online", "Hybrid"].includes(event.eventType) ? event : null;
}

async function getParticipantAccess(event, user) {
    const isOrganizer = user.role === "admin" || String(event.organizer) === String(user._id);
    const booking = isOrganizer ? null : await Booking.findOne({ event: event._id, user: user._id, status: "confirmed" }).select("_id");
    return { isOrganizer, booking, allowed: isOrganizer || Boolean(booking) };
}

function hasStarted(event) { return Date.now() >= new Date(event.date).getTime(); }
function isWithinSession(event) { return Date.now() <= new Date(event.date).getTime() + 12 * 60 * 60 * 1000; }

router.get("/:eventId/room", async (req, res) => {
    try {
        const event = await getOnlineEvent(req.params.eventId);
        if (!event) return res.status(404).json({ message: "Online event not found" });
        const access = await getParticipantAccess(event, req.user);
        const eventEnded = Date.now() > new Date(event.date).getTime() + 12 * 60 * 60 * 1000;
        if (!access.allowed) return res.status(403).json({ message: eventEnded && event.onlineDetails?.recordingUrl ? "This recording is reserved for attendees with a confirmed ticket." : "A confirmed ticket is required to enter this online event" });
        const attendance = access.booking ? await OnlineAttendance.findOne({ event: event._id, user: req.user._id }).select("totalSeconds certificateCode certificateIssuedAt") : null;
        const started = hasStarted(event);
        res.set("Cache-Control", "no-store");
        res.json({
            event: {
                _id: event._id,
                title: event.title,
                description: event.description,
                date: event.date,
                location: event.location,
                category: event.category,
                image: event.image,
                eventType: event.eventType,
                onlineDetails: {
                    joinUrl: started ? event.onlineDetails?.joinUrl || "" : "",
                    streamUrl: started ? event.onlineDetails?.streamUrl || "" : "",
                    recordingUrl: eventEnded ? event.onlineDetails?.recordingUrl || "" : "",
                    recordingAccess: event.onlineDetails?.recordingAccess || "ticket",
                    minimumAttendanceMinutes: Number(event.onlineDetails?.minimumAttendanceMinutes || 5)
                }
            },
            canJoin: started && isWithinSession(event),
            canWatchRecording: eventEnded && Boolean(event.onlineDetails?.recordingUrl),
            isOrganizer: access.isOrganizer,
            attendanceSeconds: attendance?.totalSeconds || 0,
            certificateCode: attendance?.certificateCode || "",
            certificateIssuedAt: attendance?.certificateIssuedAt || null
        });
    } catch (error) {
        console.error("Failed to open online event room", error);
        res.status(500).json({ message: "Unable to open this online event" });
    }
});

router.post("/:eventId/join", async (req, res) => {
    try {
        const event = await getOnlineEvent(req.params.eventId);
        if (!event) return res.status(404).json({ message: "Online event not found" });
        const access = await getParticipantAccess(event, req.user);
        if (!access.allowed) return res.status(403).json({ message: "A confirmed ticket is required to enter this online event" });
        if (!hasStarted(event)) return res.status(403).json({ message: "The Join Event button becomes available when the session starts" });
        if (!isWithinSession(event)) return res.status(410).json({ message: "This live session has ended. Check the recording when the organizer publishes it." });
        if (access.isOrganizer) return res.json({ joined: true, organizer: true });

        const now = new Date();
        let attendance = await OnlineAttendance.findOne({ event: event._id, user: req.user._id });
        if (!attendance) {
            try {
                attendance = await OnlineAttendance.create({ event: event._id, user: req.user._id, booking: access.booking._id, firstJoinedAt: now, lastHeartbeatAt: now, totalSeconds: 0 });
            } catch (error) {
                if (error.code !== 11000) throw error;
                attendance = await OnlineAttendance.findOne({ event: event._id, user: req.user._id });
            }
        } else {
            const elapsed = Math.max(0, Math.floor((now.getTime() - attendance.lastHeartbeatAt.getTime()) / 1000));
            if (elapsed <= 65) attendance.totalSeconds += Math.min(elapsed, 45);
            attendance.lastHeartbeatAt = now;
            await attendance.save();
        }
        res.json({ joined: true, attendanceSeconds: attendance.totalSeconds });
    } catch (error) {
        console.error("Failed to record online attendance", error);
        res.status(500).json({ message: "Unable to record attendance" });
    }
});

router.get("/:eventId/messages", async (req, res) => {
    try {
        const event = await getOnlineEvent(req.params.eventId);
        if (!event) return res.status(404).json({ message: "Online event not found" });
        const access = await getParticipantAccess(event, req.user);
        if (!access.allowed) return res.status(403).json({ message: "A confirmed ticket is required to view this event conversation" });
        if (!hasStarted(event)) return res.status(403).json({ message: "The event conversation opens when the session starts" });
        const kind = req.query.kind;
        if (!kind || !["chat", "question"].includes(String(kind))) return res.status(400).json({ message: "Choose chat or questions" });
        const messages = await OnlineMessage.find({ event: event._id, kind }).populate("user", "name role").sort({ createdAt: -1 }).limit(100).lean();
        res.set("Cache-Control", "no-store");
        res.json(messages.reverse());
    } catch (error) {
        console.error("Failed to load online conversation", error);
        res.status(500).json({ message: "Unable to load the conversation" });
    }
});

router.post("/:eventId/messages", async (req, res) => {
    try {
        const event = await getOnlineEvent(req.params.eventId);
        if (!event) return res.status(404).json({ message: "Online event not found" });
        const access = await getParticipantAccess(event, req.user);
        if (!access.allowed) return res.status(403).json({ message: "A confirmed ticket is required to join the conversation" });
        if (!hasStarted(event)) return res.status(403).json({ message: "Chat and Q&A open when the session starts" });
        const kind = String(req.body?.kind || "");
        const text = String(req.body?.text || "").trim();
        if (!["chat", "question"].includes(kind)) return res.status(400).json({ message: "Choose chat or question" });
        if (!text || text.length > 1200) return res.status(400).json({ message: "Write a message of 1 to 1,200 characters" });
        const message = await OnlineMessage.create({ event: event._id, user: req.user._id, kind, text });
        await message.populate("user", "name role");
        res.status(201).json(message);
    } catch (error) {
        console.error("Failed to send online message", error);
        res.status(500).json({ message: "Unable to send your message" });
    }
});

router.patch("/:eventId/messages/:messageId/answer", async (req, res) => {
    try {
        const event = await getOnlineEvent(req.params.eventId);
        if (!event) return res.status(404).json({ message: "Online event not found" });
        if (!mongoose.Types.ObjectId.isValid(req.params.messageId)) return res.status(400).json({ message: "Invalid question" });
        if (req.user.role !== "admin" && String(event.organizer) !== String(req.user._id)) return res.status(403).json({ message: "Only this event's organizer can answer questions" });
        const answer = String(req.body?.answer || "").trim();
        if (!answer || answer.length > 1200) return res.status(400).json({ message: "Write an answer of 1 to 1,200 characters" });
        const message = await OnlineMessage.findOneAndUpdate({ _id: req.params.messageId, event: event._id, kind: "question" }, { $set: { answer, answeredAt: new Date() } }, { new: true }).populate("user", "name role");
        if (!message) return res.status(404).json({ message: "Question not found" });
        res.json(message);
    } catch (error) {
        console.error("Failed to answer online question", error);
        res.status(500).json({ message: "Unable to save the answer" });
    }
});

router.get("/:eventId/attendees", async (req, res) => {
    try {
        const event = await getOnlineEvent(req.params.eventId);
        if (!event) return res.status(404).json({ message: "Online event not found" });
        if (req.user.role !== "admin" && String(event.organizer) !== String(req.user._id)) return res.status(403).json({ message: "Only the event organizer can view attendance" });
        const attendees = await OnlineAttendance.find({ event: event._id }).populate("user", "name email").sort({ firstJoinedAt: 1 }).lean();
        res.json(attendees);
    } catch (error) {
        console.error("Failed to load online attendance", error);
        res.status(500).json({ message: "Unable to load attendance" });
    }
});

router.post("/:eventId/certificate", async (req, res) => {
    try {
        const event = await getOnlineEvent(req.params.eventId);
        if (!event) return res.status(404).json({ message: "Online event not found" });
        const access = await getParticipantAccess(event, req.user);
        if (!access.allowed || !access.booking) return res.status(403).json({ message: "A confirmed participant ticket is required for a certificate" });
        if (Date.now() <= new Date(event.date).getTime() + 12 * 60 * 60 * 1000) return res.status(403).json({ message: "Certificates are available after the online session ends" });
        const attendance = await OnlineAttendance.findOne({ event: event._id, user: req.user._id });
        const requiredSeconds = Math.max(1, Number(event.onlineDetails?.minimumAttendanceMinutes || 5)) * 60;
        if (!attendance || attendance.totalSeconds < requiredSeconds) return res.status(403).json({ message: `Attend at least ${Math.ceil(requiredSeconds / 60)} minutes to earn a certificate` });
        if (!attendance.certificateCode) {
            attendance.certificateCode = crypto.randomBytes(12).toString("hex").toUpperCase();
            attendance.certificateIssuedAt = new Date();
            await attendance.save();
        }
        res.json({ event: event.title, attendee: req.user.name || req.user.email, issuedAt: attendance.certificateIssuedAt, code: attendance.certificateCode });
    } catch (error) {
        console.error("Failed to issue online certificate", error);
        res.status(500).json({ message: "Unable to issue the certificate" });
    }
});

module.exports = router;
