const nodemailer = require("nodemailer");

function isEmailConfigured() {
    return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS && process.env.SMTP_FROM);
}

function createTransporter() {
    const port = Number(process.env.SMTP_PORT || 587);
    return nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure: String(process.env.SMTP_SECURE || (port === 465)).toLowerCase() === "true",
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
}

function escapeHtml(value = "") {
    return String(value).replace(/[&<>\"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" })[char]);
}

async function sendPasswordResetEmail({ to, resetUrl }) {
    const transporter = createTransporter();

    await transporter.sendMail({
        from: process.env.SMTP_FROM,
        to,
        subject: "Reset your EventHub password",
        text: `We received a request to reset your EventHub password. This link expires in 15 minutes:\n\n${resetUrl}\n\nIf you did not request this, you can ignore this email.`,
        html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#14202b"><h1 style="color:#6d4aff">Reset your password</h1><p>We received a request to reset your EventHub password.</p><p><a href="${resetUrl}" style="display:inline-block;padding:13px 20px;border-radius:8px;background:#6d4aff;color:#fff;text-decoration:none">Choose a new password</a></p><p>This link expires in 15 minutes. If you did not request this, you can ignore this email.</p></div>`,
    });
}

async function sendOnlineEventReminder({ to, attendeeName, eventTitle, eventDate, eventUrl, lead }) {
    const transporter = createTransporter();
    const safeName = escapeHtml(attendeeName || "there");
    const safeTitle = escapeHtml(eventTitle);
    const safeDate = escapeHtml(new Date(eventDate).toLocaleString());
    const safeEventUrl = escapeHtml(eventUrl);
    await transporter.sendMail({
        from: process.env.SMTP_FROM,
        to,
        subject: `Reminder: ${eventTitle} is coming up`,
        text: `Hi ${attendeeName || "there"},\n\nYour online event ${eventTitle} starts ${safeDate}. Open your EventHub event room when the session starts:\n${eventUrl}\n\nYou received this because you booked the event.`,
        html: `<div style="font-family:Arial,sans-serif;max-width:580px;margin:auto;padding:28px;color:#182033"><p style="color:#694bdf;font-weight:700;letter-spacing:2px">EVENTHUB · EVENT REMINDER</p><h1 style="font-size:26px">Your online event is ${escapeHtml(lead)} away</h1><p>Hi ${safeName},</p><p><strong>${safeTitle}</strong> starts on ${safeDate}.</p><p>Your ticket is confirmed. Sign in to EventHub to enter the virtual room when it opens.</p><p><a href="${safeEventUrl}" style="display:inline-block;padding:12px 18px;border-radius:9px;background:#694bdf;color:#fff;text-decoration:none">Open EventHub</a></p><p style="color:#6b7280;font-size:12px">You received this reminder because you booked the event.</p></div>`,
    });
}

module.exports = { isEmailConfigured, sendPasswordResetEmail, sendOnlineEventReminder };
