const attempts = new Map();

function rateLimit({ windowMs = 15 * 60 * 1000, max = 10 } = {}) {
    return (req, res, next) => {
        const now = Date.now();
        const key = `${req.ip}:${req.baseUrl}${req.path}`;
        const current = attempts.get(key);
        const record = !current || current.resetAt <= now ? { count: 0, resetAt: now + windowMs } : current;
        record.count += 1;
        attempts.set(key, record);
        if (attempts.size > 5000) {
            for (const [attemptKey, attempt] of attempts) {
                if (attempt.resetAt <= now) attempts.delete(attemptKey);
            }
        }
        if (record.count > max) {
            res.set("Retry-After", String(Math.max(1, Math.ceil((record.resetAt - now) / 1000))));
            return res.status(429).json({ message: "Too many attempts. Please wait and try again." });
        }
        next();
    };
}

module.exports = rateLimit;
