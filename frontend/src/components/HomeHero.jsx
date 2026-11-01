import { useEffect, useRef } from "react";
import {
    motion,
    MotionConfig,
    animate,
    useMotionTemplate,
    useMotionValue,
    useScroll,
    useSpring,
    useTransform,
} from "framer-motion";
import { ArrowRight, Plus, Sparkles, Ticket, MapPin } from "lucide-react";
import "./HomeHero.css";

const EASE = [0.22, 1, 0.36, 1];

const MARQUEE_WORDS = [
    "Concerts",
    "Festivals",
    "Workshops",
    "Sports",
    "Tech Talks",
    "Arts",
    "Meetups",
    "Conferences",
];

/* ---------- Headline: each word rises out of a mask ---------- */
function RevealLine({ text, delay = 0, gradient = false }) {
    return (
        <span className={`hx-line ${gradient ? "hx-line-grad" : ""}`}>
            {text.split(" ").map((word, i) => (
                <span className="hx-word-mask" key={i}>
                    <motion.span
                        className="hx-word"
                        style={{ transformOrigin: "0% 100%" }}
                        initial={{ y: "115%", rotate: 7 }}
                        animate={{ y: "0%", rotate: 0 }}
                        transition={{
                            duration: 1.1,
                            ease: EASE,
                            delay: delay + i * 0.1,
                        }}
                    >
                        {word}&nbsp;
                    </motion.span>
                </span>
            ))}
        </span>
    );
}

/* ---------- Button that is pulled toward the cursor ---------- */
function Magnetic({ children, strength = 0.35 }) {
    const ref = useRef(null);
    const mx = useMotionValue(0);
    const my = useMotionValue(0);
    const x = useSpring(mx, { stiffness: 220, damping: 16, mass: 0.4 });
    const y = useSpring(my, { stiffness: 220, damping: 16, mass: 0.4 });

    const handleMove = (e) => {
        const rect = ref.current.getBoundingClientRect();
        mx.set((e.clientX - (rect.left + rect.width / 2)) * strength);
        my.set((e.clientY - (rect.top + rect.height / 2)) * strength);
    };

    const handleLeave = () => {
        mx.set(0);
        my.set(0);
    };

    return (
        <motion.div
            ref={ref}
            style={{ x, y, display: "inline-block" }}
            onMouseMove={handleMove}
            onMouseLeave={handleLeave}
        >
            {children}
        </motion.div>
    );
}

/* ---------- Number that counts up ---------- */
function CountUp({ to }) {
    const value = useMotionValue(0);
    const rounded = useTransform(value, (v) => Math.round(v));

    useEffect(() => {
        const controls = animate(value, to, {
            duration: 1.8,
            ease: EASE,
            delay: 1.3,
        });
        return () => controls.stop();
    }, [to, value]);

    return <motion.span>{rounded}</motion.span>;
}

/* ---------- Layer that moves with the mouse (depth effect) ---------- */
function Depth({ sx, sy, amount, className, children }) {
    const x = useTransform(sx, [0, 1], [amount, -amount]);
    const y = useTransform(sy, [0, 1], [amount, -amount]);

    return (
        <motion.div className={className} style={{ x, y }}>
            {children}
        </motion.div>
    );
}

function HomeHero({ eventCount = 0, onViewEvents, onCreateEvent, onLogin }) {
    const ref = useRef(null);

    // Mouse position inside the hero (0 to 1)
    const nx = useMotionValue(0.5);
    const ny = useMotionValue(0.5);
    const sx = useSpring(nx, { stiffness: 60, damping: 20 });
    const sy = useSpring(ny, { stiffness: 60, damping: 20 });

    // Spotlight that follows the cursor
    const spotX = useTransform(sx, (v) => v * 100);
    const spotY = useTransform(sy, (v) => v * 100);
    const spotlight = useMotionTemplate`radial-gradient(520px circle at ${spotX}% ${spotY}%, rgba(124, 92, 255, 0.3), transparent 60%)`;

    // Scroll effects
    const { scrollYProgress } = useScroll({
        target: ref,
        offset: ["start start", "end start"],
    });
    const bgY = useTransform(scrollYProgress, [0, 1], ["0%", "16%"]);
    const contentY = useTransform(scrollYProgress, [0, 1], [0, -90]);
    const contentOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0]);

    const handleMouseMove = (e) => {
        const rect = ref.current.getBoundingClientRect();
        nx.set((e.clientX - rect.left) / rect.width);
        ny.set((e.clientY - rect.top) / rect.height);
    };

    const handleMouseLeave = () => {
        nx.set(0.5);
        ny.set(0.5);
    };

    return (
        <MotionConfig reducedMotion="user">
            <section
                className="hx-hero"
                ref={ref}
                onMouseMove={handleMouseMove}
                onMouseLeave={handleMouseLeave}
            >
                {/* ---------- Background layers ---------- */}
                <motion.div
                    className="hx-bg"
                    style={{ y: bgY }}
                    initial={{ scale: 1.2 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 2.8, ease: EASE }}
                />
                <div className="hx-shade" />

                <motion.div
                    className="hx-orb hx-orb-a"
                    animate={{ x: [0, -130, 40, 0], y: [0, 110, -30, 0], scale: [1, 1.2, 0.95, 1] }}
                    transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
                />
                <motion.div
                    className="hx-orb hx-orb-b"
                    animate={{ x: [0, 150, -60, 0], y: [0, -90, 40, 0], scale: [1, 1.15, 1, 1] }}
                    transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
                />
                <motion.div
                    className="hx-orb hx-orb-c"
                    animate={{ x: [0, -80, 60, 0], y: [0, -60, 30, 0] }}
                    transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
                />

                <motion.div className="hx-spotlight" style={{ background: spotlight }} />
                <div className="hx-grain" />

                {/* ---------- Main content ---------- */}
                <motion.div
                    className="hx-content"
                    style={{ y: contentY, opacity: contentOpacity }}
                >
                    <motion.div
                        className="hx-badge"
                        initial={{ opacity: 0, y: 20, filter: "blur(8px)" }}
                        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                        transition={{ duration: 0.9, ease: EASE, delay: 0.2 }}
                    >
                        <span className="hx-live-dot" />
                        DISCOVER WHAT&apos;S HAPPENING
                    </motion.div>

                    <h1 className="hx-title">
                        <RevealLine text="Moments worth" delay={0.35} />
                        <RevealLine text="showing up for." delay={0.65} gradient />
                    </h1>

                    <motion.p
                        className="hx-description"
                        initial={{ opacity: 0, y: 24 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.9, ease: EASE, delay: 1.0 }}
                    >
                        Discover concerts, festivals, workshops, sports and
                        experiences happening around you.
                    </motion.p>

                    <motion.div
                        className="hx-buttons"
                        initial={{ opacity: 0, y: 24 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.9, ease: EASE, delay: 1.15 }}
                    >
                        <Magnetic>
                            <motion.button
                                className="hx-btn hx-btn-primary"
                                onClick={() => onLogin ? onLogin() : onViewEvents && onViewEvents()}
                                whileTap={{ scale: 0.95 }}
                            >
                                {onLogin ? "Get started" : "Explore Events"}
                                <ArrowRight size={18} className="hx-arrow" />
                            </motion.button>
                        </Magnetic>

                        <Magnetic>
                            <motion.button
                                className="hx-btn hx-btn-glass"
                                onClick={() => onLogin ? onViewEvents && onViewEvents() : onCreateEvent && onCreateEvent()}
                                whileTap={{ scale: 0.95 }}
                            >
                                {onLogin ? <Ticket size={18} /> : <Plus size={18} />}
                                {onLogin ? "Explore events" : "Create an Event"}
                            </motion.button>
                        </Magnetic>
                    </motion.div>
                </motion.div>

                {/* ---------- Floating glass cards (depth on mouse move) ---------- */}
                <Depth sx={sx} sy={sy} amount={26} className="hx-depth hx-pos-1">
                    <motion.div
                        className="hx-card hx-card-stat"
                        initial={{ opacity: 0, x: 80, rotate: 5 }}
                        animate={{ opacity: 1, x: 0, rotate: 0 }}
                        transition={{ duration: 1.1, ease: EASE, delay: 1.3 }}
                    >
                        <motion.div
                            animate={{ y: [0, -12, 0] }}
                            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
                        >
                            <span className="hx-card-label">
                                <Sparkles size={14} /> EVENTS AVAILABLE
                            </span>
                            <div className="hx-stat-row">
                                <strong className="hx-stat-number">
                                    <CountUp to={eventCount} />
                                    {eventCount > 0 && "+"}
                                </strong>
                                <div className="hx-bars">
                                    {[0, 1, 2, 3, 4].map((i) => (
                                        <motion.span
                                            key={i}
                                            animate={{ height: ["25%", "100%", "45%", "85%", "25%"] }}
                                            transition={{
                                                duration: 3.2 + i * 0.4,
                                                repeat: Infinity,
                                                ease: "easeInOut",
                                                delay: i * 0.18,
                                            }}
                                        />
                                    ))}
                                </div>
                            </div>
                        </motion.div>
                    </motion.div>
                </Depth>

                <Depth sx={sx} sy={sy} amount={44} className="hx-depth hx-pos-2">
                    <motion.div
                        className="hx-card hx-card-ticket"
                        initial={{ opacity: 0, x: 80, rotate: -4 }}
                        animate={{ opacity: 1, x: 0, rotate: 0 }}
                        transition={{ duration: 1.1, ease: EASE, delay: 1.5 }}
                    >
                        <motion.div
                            className="hx-card-row"
                            animate={{ y: [0, 10, 0] }}
                            transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
                        >
                            <span className="hx-card-icon">
                                <Ticket size={20} />
                            </span>
                            <div>
                                <strong>Instant booking</strong>
                                <small>Reserve tickets in a few clicks</small>
                            </div>
                        </motion.div>
                    </motion.div>
                </Depth>

                <Depth sx={sx} sy={sy} amount={18} className="hx-depth hx-pos-3">
                    <motion.div
                        className="hx-card hx-card-pill"
                        initial={{ opacity: 0, x: 80, rotate: 3 }}
                        animate={{ opacity: 1, x: 0, rotate: 0 }}
                        transition={{ duration: 1.1, ease: EASE, delay: 1.7 }}
                    >
                        <motion.div
                            className="hx-card-row"
                            animate={{ y: [0, -8, 0] }}
                            transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
                        >
                            <MapPin size={16} />
                            <span>Events near you</span>
                        </motion.div>
                    </motion.div>
                </Depth>

                {/* ---------- Scroll hint ---------- */}
                <motion.div
                    className="hx-scroll"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 2, duration: 1 }}
                >
                    <span className="hx-mouse">
                        <motion.i
                            animate={{ y: [0, 11, 0], opacity: [1, 0.2, 1] }}
                            transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
                        />
                    </span>
                    SCROLL
                </motion.div>

                {/* ---------- Marquee strip ---------- */}
                <motion.div
                    className="hx-marquee"
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 1, ease: EASE, delay: 1.6 }}
                >
                    <div className="hx-marquee-mask">
                        <motion.div
                            className="hx-marquee-track"
                            animate={{ x: ["0%", "-50%"] }}
                            transition={{ duration: 32, ease: "linear", repeat: Infinity }}
                        >
                            {[...MARQUEE_WORDS, ...MARQUEE_WORDS].map((word, i) => (
                                <span className="hx-marquee-item" key={i}>
                                    <Sparkles size={13} />
                                    {word}
                                </span>
                            ))}
                        </motion.div>
                    </div>
                </motion.div>
            </section>
        </MotionConfig>
    );
}

export default HomeHero;
