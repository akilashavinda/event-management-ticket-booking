const nodemailer = require("nodemailer");

function isEmailConfigured() {
    return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS && process.env.SMTP_FROM);
}

async function sendPasswordResetEmail({ to, resetUrl }) {
    const port = Number(process.env.SMTP_PORT || 587);
    const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure: String(process.env.SMTP_SECURE || (port === 465)).toLowerCase() === "true",
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });

    await transporter.sendMail({
        from: process.env.SMTP_FROM,
        to,
        subject: "Reset your EventHub password",
        text: `We received a request to reset your EventHub password. This link expires in 15 minutes:\n\n${resetUrl}\n\nIf you did not request this, you can ignore this email.`,
        html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#14202b"><h1 style="color:#6d4aff">Reset your password</h1><p>We received a request to reset your EventHub password.</p><p><a href="${resetUrl}" style="display:inline-block;padding:13px 20px;border-radius:8px;background:#6d4aff;color:#fff;text-decoration:none">Choose a new password</a></p><p>This link expires in 15 minutes. If you did not request this, you can ignore this email.</p></div>`,
    });
}

module.exports = { isEmailConfigured, sendPasswordResetEmail };
