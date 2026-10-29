const crypto = require("crypto");
const User = require("../models/User");

const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");

function issueToken(userId, sessionVersion = 0) {
    const secret = process.env.JWT_SECRET;
    if (!secret || secret.length < 32) throw new Error("JWT_SECRET must be at least 32 characters");
    const payload = encode({ sub: String(userId), ver: sessionVersion, exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7 });
    const signature = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
    return `${payload}.${signature}`;
}

async function authenticate(req, res, next) {
    try {
        const [payload, signature, extra] = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "").split(".");
        const secret = process.env.JWT_SECRET;
        if (!payload || !signature || extra || !secret) return res.status(401).json({ message: "Please log in to continue" });
        const expected = crypto.createHmac("sha256", secret).update(payload).digest();
        const actual = Buffer.from(signature, "base64url");
        if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) return res.status(401).json({ message: "Your session is invalid. Please log in again." });
        const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
        if (!claims.sub || !Number.isFinite(claims.exp) || claims.exp <= Date.now() / 1000) return res.status(401).json({ message: "Your session has expired. Please log in again." });
        const user = await User.findById(claims.sub).select("name email role createdAt phone avatar notifications eventPreferences +sessionVersion");
        if (!user) return res.status(401).json({ message: "Account no longer exists" });
        if ((Number(claims.ver) || 0) !== (Number(user.sessionVersion) || 0)) return res.status(401).json({ message: "Your session has been signed out. Please log in again." });
        req.user = user;
        next();
    } catch {
        return res.status(401).json({ message: "Please log in again" });
    }
}

function requireRole(...roles) {
    return (req, res, next) => roles.includes(req.user?.role)
        ? next()
        : res.status(403).json({ message: "You do not have permission to do that" });
}

module.exports = { authenticate, issueToken, requireRole };
