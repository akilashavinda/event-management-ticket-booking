import { useState } from "react";
import { motion, MotionConfig } from "framer-motion";
import { ArrowUp, ArrowUpRight, Mail, Send, Check } from "lucide-react";
import "./HomeFooter.css";

const EASE = [0.22, 1, 0.36, 1];

const stagger = {
    hidden: {},
    show: { transition: { staggerChildren: 0.12 } },
};

const fadeUp = {
    hidden: { opacity: 0, y: 32 },
    show: { opacity: 1, y: 0, transition: { duration: 0.8, ease: EASE } },
};

function HomeFooter({ onViewEvents, onViewBookings, onCreateEvent, onContact }) {
    const [email, setEmail] = useState("");
    const [subscribed, setSubscribed] = useState(false);

    // Front-end only for now (no backend route yet)
    const handleSubscribe = (e) => {
        e.preventDefault();

        if (!email.trim()) {
            return;
        }

        setSubscribed(true);
        setEmail("");
    };

    const scrollToTop = () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    return (
        <MotionConfig reducedMotion="user">
            <footer className="hf">

                <div className="hf-glow" />

                <motion.div
                    className="hf-inner"
                    variants={stagger}
                    initial="hidden"
                    whileInView="show"
                    viewport={{ once: true, margin: "-80px" }}
                >

                    {/* ---------- Newsletter ---------- */}
                    <motion.div className="hf-cta" variants={fadeUp}>

                        <div className="hf-cta-text">
                            <span className="hf-eyebrow">STAY IN THE LOOP</span>
                            <h3>Never miss a moment.</h3>
                            <p>
                                Get the best new events delivered to your inbox.
                            </p>
                        </div>

                        {subscribed ? (
                            <motion.div
                                className="hf-success"
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ duration: 0.5, ease: EASE }}
                            >
                                <span className="hf-success-icon">
                                    <Check size={16} />
                                </span>
                                You&apos;re on the list. Thank you!
                            </motion.div>
                        ) : (
                            <form className="hf-form" onSubmit={handleSubscribe}>
                                <Mail size={18} className="hf-form-icon" />

                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="Enter your email"
                                    aria-label="Email address"
                                    required
                                />

                                <motion.button
                                    type="submit"
                                    className="hf-subscribe"
                                    whileTap={{ scale: 0.95 }}
                                >
                                    Subscribe
                                    <Send size={15} />
                                </motion.button>
                            </form>
                        )}

                    </motion.div>


                    {/* ---------- Link columns ---------- */}
                    <motion.div className="hf-grid" variants={fadeUp}>

                        <div className="hf-brand-col">

                            <div className="hf-brand">
                                <div className="hf-mark">E</div>
                                <span>EventHub</span>
                            </div>

                            <p className="hf-tagline">
                                Discover. Book. Experience. Your home for
                                unforgettable events.
                            </p>

                            <div className="hf-social">
                                <a href="#" onClick={(e) => e.preventDefault()}>Instagram</a>
                                <a href="#" onClick={(e) => e.preventDefault()}>X</a>
                                <a href="#" onClick={(e) => e.preventDefault()}>LinkedIn</a>
                                <a href="#" onClick={(e) => e.preventDefault()}>YouTube</a>
                            </div>

                        </div>


                        <div className="hf-col">
                            <h4>EXPLORE</h4>

                            <button className="hf-link" onClick={() => onViewEvents()}>
                                Events <ArrowUpRight size={14} />
                            </button>
                            <button className="hf-link" onClick={() => onViewBookings()}>
                                My Bookings <ArrowUpRight size={14} />
                            </button>
                            <button className="hf-link" onClick={() => onCreateEvent()}>
                                Create Event <ArrowUpRight size={14} />
                            </button>
                        </div>


                        <div className="hf-col">
                            <h4>CATEGORIES</h4>

                            <button className="hf-link" onClick={() => onViewEvents()}>
                                Music <ArrowUpRight size={14} />
                            </button>
                            <button className="hf-link" onClick={() => onViewEvents()}>
                                Technology <ArrowUpRight size={14} />
                            </button>
                            <button className="hf-link" onClick={() => onViewEvents()}>
                                Sports <ArrowUpRight size={14} />
                            </button>
                            <button className="hf-link" onClick={() => onViewEvents()}>
                                Arts <ArrowUpRight size={14} />
                            </button>
                        </div>


                        <div className="hf-col">
                            <h4>CONTACT</h4>

                            <button className="hf-link" onClick={onContact}>
                                Contact us <ArrowUpRight size={14} />
                            </button>

                            <a className="hf-link" href="mailto:hello@eventhub.com">
                                hello@eventhub.com
                            </a>
                            <span className="hf-note">Support available 24/7</span>
                        </div>

                    </motion.div>

                </motion.div>


                {/* ---------- Big watermark ---------- */}
                <motion.div
                    className="hf-watermark"
                    aria-hidden="true"
                    initial={{ opacity: 0, y: 70 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 1.2, ease: EASE }}
                >
                    EventHub
                </motion.div>


                {/* ---------- Bottom bar ---------- */}
                <div className="hf-bottom">

                    <span>&copy; 2026 EventHub. All rights reserved.</span>

                    <span className="hf-bottom-center">
                        Built for unforgettable moments.
                    </span>

                    <motion.button
                        className="hf-top"
                        onClick={scrollToTop}
                        whileHover={{ y: -4 }}
                        whileTap={{ scale: 0.9 }}
                        aria-label="Back to top"
                    >
                        <ArrowUp size={18} />
                    </motion.button>

                </div>

            </footer>
        </MotionConfig>
    );
}

export default HomeFooter;
