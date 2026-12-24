const Booking = require("../models/Booking");
const Event = require("../models/Event");
const { isEmailConfigured, sendOnlineEventReminder } = require("./email");

async function sendWindowReminders(event, { flag, lead }) {
    if (!isEmailConfigured()) return;
    const sentPath = `onlineReminders.${flag}`;
    const bookings = await Booking.find({ event: event._id, status: "confirmed", [sentPath]: { $ne: true } }).populate("user", "name email notifications");
    for (const booking of bookings) {
        const shouldSend = booking.user?.email && booking.user.notifications?.eventReminders !== false;
        try {
            if (shouldSend) {
                const clientUrl = String(process.env.CLIENT_URL || "http://localhost:5173").replace(/\/$/, "");
                const eventUrl = `${clientUrl}/?page=online-room&eventId=${encodeURIComponent(event._id)}`;
                await sendOnlineEventReminder({
                    to: booking.user.email,
                    attendeeName: booking.user.name,
                    eventTitle: event.title,
                    eventDate: event.date,
                    eventUrl,
                    lead
                });
            }
            await Booking.updateOne({ _id: booking._id }, { $set: { [sentPath]: true } });
        } catch (error) {
            console.error(`Could not send ${lead} online event reminder to booking ${booking._id}: ${error.message}`);
        }
    }
}

let reminderRunInProgress = false;
async function sendUpcomingOnlineReminders(now = Date.now()) {
    if (!isEmailConfigured() || reminderRunInProgress) return;
    reminderRunInProgress = true;
    try {
        const dayStart = new Date(now + 23 * 60 * 60 * 1000 + 55 * 60 * 1000);
        const dayEnd = new Date(now + 24 * 60 * 60 * 1000 + 5 * 60 * 1000);
        const hourStart = new Date(now + 55 * 60 * 1000);
        const hourEnd = new Date(now + 65 * 60 * 1000);
        const dayEvents = await Event.find({ eventType: { $in: ["Online", "Hybrid"] }, date: { $gte: dayStart, $lte: dayEnd } }).select("title date");
        const hourEvents = await Event.find({ eventType: { $in: ["Online", "Hybrid"] }, date: { $gte: hourStart, $lte: hourEnd } }).select("title date");
        for (const event of dayEvents) await sendWindowReminders(event, { flag: "dayBeforeSent", lead: "about 24 hours" });
        for (const event of hourEvents) await sendWindowReminders(event, { flag: "hourBeforeSent", lead: "about one hour" });
    } finally {
        reminderRunInProgress = false;
    }
}

module.exports = { sendUpcomingOnlineReminders };
