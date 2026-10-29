const express = require("express");
const bcrypt = require("bcrypt");
const crypto = require("crypto");
const User = require("../models/User");
const Booking = require("../models/Booking");
const Event = require("../models/Event");
const { authenticate, issueToken } = require("../middleware/auth");
const rateLimit = require("../middleware/rateLimit");
const { isEmailConfigured, sendPasswordResetEmail } = require("../services/email");

const router = express.Router();
const publicUser = (user) => ({
    id: String(user._id), name: user.name, email: user.email, role: user.role,
    createdAt: user.createdAt, phone: user.phone || "", avatar: user.avatar || "",
    notifications: user.notifications, eventPreferences: user.eventPreferences
});
const sendError = (res, error, fallback) => {
    if (error.code === 11000) return res.status(409).json({ message: "An account with this email already exists" });
    if (error.name === "ValidationError" || error.name === "CastError") return res.status(400).json({ message: error.message });
    console.error(fallback, error);
    return res.status(500).json({ message: fallback });
};

router.post("/register", rateLimit({ max: 5 }), async (req, res) => {
    try {
        const name = String(req.body?.name || "").trim();
        const email = String(req.body?.email || "").trim().toLowerCase();
        const password = req.body?.password;
        const role = req.body?.role || "customer";
        if (name.length < 2 || name.length > 100) return res.status(400).json({ message: "Name must be between 2 and 100 characters" });
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return res.status(400).json({ message: "Enter a valid email address" });
        if (typeof password !== "string" || password.length < 8 || password.length > 72) return res.status(400).json({ message: "Password must be between 8 and 72 characters" });
        if (!["customer", "organizer"].includes(role)) return res.status(400).json({ message: "Choose a valid account type" });
        const user = await User.create({ name, email, password: await bcrypt.hash(password, 12), role });
        res.status(201).json({ message: "Account created successfully", user: publicUser(user), token: issueToken(user._id, user.sessionVersion || 0) });
    } catch (error) { sendError(res, error, "Registration failed"); }
});

router.post("/login", rateLimit({ max: 10 }), async (req, res) => {
    try {
        const email = String(req.body?.email || "").trim().toLowerCase();
        const password = req.body?.password;
        if (!email || typeof password !== "string") return res.status(400).json({ message: "Email and password are required" });
        const user = await User.findOne({ email }).select("+password +sessionVersion");
        if (!user || !await bcrypt.compare(password, user.password)) return res.status(401).json({ message: "Invalid email or password" });
        res.json({ message: "Login successful", user: publicUser(user), token: issueToken(user._id, user.sessionVersion || 0) });
    } catch (error) { sendError(res, error, "Login failed"); }
});

router.post("/forgot-password", rateLimit({ max: 5 }), async (req, res) => {
    try {
        const emailConfigured = isEmailConfigured();
        const devLinkEnabled = process.env.PASSWORD_RESET_DEV_LINK === "true";
        if (!emailConfigured && !devLinkEnabled) {
            return res.status(503).json({ message: "Password reset delivery is not configured for this environment." });
        }

        const email = String(req.body?.email || "").trim().toLowerCase();
        const response = { message: "If an account exists for that email, a password reset link is ready. It expires in 15 minutes." };
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return res.json(response);

        const user = await User.findOne({ email }).select("+passwordResetTokenHash +passwordResetExpiresAt");
        if (user) {
            const resetToken = crypto.randomBytes(32).toString("hex");
            user.passwordResetTokenHash = crypto.createHash("sha256").update(resetToken).digest("hex");
            user.passwordResetExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
            await user.save();

            const resetUrl = new URL(process.env.CLIENT_URL || "http://localhost:5173");
            resetUrl.searchParams.set("page", "reset-password");
            resetUrl.searchParams.set("token", resetToken);
            if (emailConfigured) {
                try {
                    await sendPasswordResetEmail({ to: user.email, resetUrl: resetUrl.toString() });
                    response.message = "If an account exists for that email, a password reset link has been sent. It expires in 15 minutes.";
                } catch (mailError) {
                    user.passwordResetTokenHash = undefined;
                    user.passwordResetExpiresAt = undefined;
                    await user.save();
                    console.error("Password reset email delivery failed:", mailError.message);
                    return res.status(502).json({ message: "We couldn’t send the reset email. Please try again later." });
                }
            } else {
                response.resetUrl = resetUrl.toString();
                response.localDemo = true;
            }
        }

        res.json(response);
    } catch (error) { sendError(res, error, "Unable to prepare password reset"); }
});

router.post("/reset-password", rateLimit({ max: 10 }), async (req, res) => {
    try {
        if (!isEmailConfigured() && process.env.PASSWORD_RESET_DEV_LINK !== "true") {
            return res.status(503).json({ message: "Password reset delivery is not configured for this environment." });
        }

        const token = String(req.body?.token || "");
        const newPassword = req.body?.newPassword;
        if (!/^[a-f0-9]{64}$/i.test(token)) return res.status(400).json({ message: "This reset link is invalid or has expired." });
        if (typeof newPassword !== "string" || newPassword.length < 8 || newPassword.length > 72) {
            return res.status(400).json({ message: "Your password must be between 8 and 72 characters." });
        }

        const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
        const updatedUser = await User.findOneAndUpdate(
            { passwordResetTokenHash: tokenHash, passwordResetExpiresAt: { $gt: new Date() } },
            {
                $set: { password: await bcrypt.hash(newPassword, 12) },
                $unset: { passwordResetTokenHash: "", passwordResetExpiresAt: "" },
                $inc: { sessionVersion: 1 }
            },
            { new: true }
        );
        if (!updatedUser) return res.status(400).json({ message: "This reset link is invalid or has expired." });
        res.json({ message: "Your password has been updated. You can now log in." });
    } catch (error) { sendError(res, error, "Unable to reset password"); }
});

router.get("/me", authenticate, (req, res) => res.json({ user: publicUser(req.user) }));

router.post("/me/become-organizer", authenticate, async (req, res) => {
    try {
        if (req.user.role === "admin" || req.user.role === "organizer") return res.json({ user: publicUser(req.user) });
        const user = await User.findByIdAndUpdate(req.user._id, { $set: { role: "organizer" } }, { new: true, runValidators: true });
        res.json({ message: "Your account is now an organizer account", user: publicUser(user) });
    } catch (error) { sendError(res, error, "Unable to enable organizer tools"); }
});

router.post("/logout", authenticate, async (req, res) => {
    try {
        await User.updateOne({ _id: req.user._id }, { $inc: { sessionVersion: 1 } });
        res.json({ message: "Signed out successfully" });
    } catch (error) { sendError(res, error, "Failed to sign out"); }
});

router.put("/me/settings", authenticate, async (req, res) => {
    try {
        const user = req.user;
        const { name, email, phone, avatar, notifications, eventPreferences } = req.body || {};
        if (name !== undefined) {
            const value = String(name).trim();
            if (value.length < 2 || value.length > 100) return res.status(400).json({ message: "Name must be between 2 and 100 characters" });
            user.name = value;
        }
        if (email !== undefined) {
            const value = String(email).trim().toLowerCase();
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return res.status(400).json({ message: "Enter a valid email address" });
            const duplicate = await User.exists({ email: value, _id: { $ne: user._id } });
            if (duplicate) return res.status(409).json({ message: "That email address is already in use" });
            user.email = value;
        }
        if (phone !== undefined) user.phone = String(phone).trim().slice(0, 40);
        if (avatar !== undefined) {
            if (typeof avatar !== "string" || avatar.length > 2_700_000) return res.status(413).json({ message: "Profile image must be smaller than 2 MB" });
            user.avatar = avatar;
        }
        if (notifications && typeof notifications === "object") {
            for (const key of ["bookingConfirmation", "cancellationUpdates", "eventReminders", "announcements"]) {
                if (typeof notifications[key] === "boolean") user.notifications[key] = notifications[key];
            }
        }
        if (eventPreferences && typeof eventPreferences === "object") {
            const allowedCategories = ["Music", "Technology", "Sports", "Business", "Education", "Entertainment", "Other"];
            const allowedTypes = ["In person", "Online", "Hybrid"];
            if (Array.isArray(eventPreferences.categories)) user.eventPreferences.categories = [...new Set(eventPreferences.categories.map(String).filter((v) => allowedCategories.includes(v)))];
            if (Array.isArray(eventPreferences.types)) user.eventPreferences.types = [...new Set(eventPreferences.types.map(String).filter((v) => allowedTypes.includes(v)))];
            if (eventPreferences.location !== undefined) user.eventPreferences.location = String(eventPreferences.location).trim().slice(0, 100);
        }
        await user.save();
        res.json({ message: "Settings saved", user: publicUser(user) });
    } catch (error) { sendError(res, error, "Failed to save settings"); }
});

router.post("/me/change-password", authenticate, async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body || {};
        if (typeof newPassword !== "string" || newPassword.length < 8 || newPassword.length > 72) return res.status(400).json({ message: "New password must be between 8 and 72 characters" });
        const user = await User.findById(req.user._id).select("+password +sessionVersion");
        if (!user || !await bcrypt.compare(String(currentPassword || ""), user.password)) {
            return res.status(401).json({ message: "Current password is incorrect" });
        }
        user.password = await bcrypt.hash(newPassword, 12);
        user.sessionVersion = (user.sessionVersion || 0) + 1;
        await user.save();
        res.json({ message: "Password updated successfully", token: issueToken(user._id, user.sessionVersion) });
    } catch (error) { sendError(res, error, "Failed to update password"); }
});

router.delete("/me", authenticate, async (req, res) => {
    try {
        const password = req.body?.password;
        const user = await User.findById(req.user._id).select("+password");
        if (!user) return res.status(404).json({ message: "User not found" });
        if (!await bcrypt.compare(String(password || ""), user.password)) return res.status(401).json({ message: "Password is incorrect" });
        await Booking.deleteMany({ user: user._id });
        await Event.updateMany({ organizer: user._id }, { $set: { organizer: null } });
        await user.deleteOne();
        res.json({ message: "Account deleted" });
    } catch (error) { sendError(res, error, "Failed to delete account"); }
});

module.exports = router;
