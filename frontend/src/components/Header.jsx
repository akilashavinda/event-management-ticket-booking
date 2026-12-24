import { motion } from "framer-motion";
import { LogOut, MessageCircle, UserRound } from "lucide-react";

function Header({ title, onLogout, onViewProfile, onContact }) {
    return (
        <motion.header
            className="glass app-header"
            initial={{ y: -80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ type: "spring", stiffness: 120, damping: 18 }}
        >
            <div className="event-logo">
                <motion.div
                    className="event-logo-icon"
                    whileHover={{ rotate: 12, scale: 1.1 }}
                    transition={{ type: "spring", stiffness: 300 }}
                >
                    E
                </motion.div>
                <span className="gradient-text">EventHub</span>
            </div>

            <div className="app-header-actions">
                {title && <div className="app-header-label">{title}</div>}

                {onViewProfile && (
                    <motion.button
                        className="btn btn-ghost profile-nav-button"
                        onClick={onViewProfile}
                        aria-label="My profile"
                        whileTap={{ scale: 0.95 }}
                    >
                        <UserRound size={15} />
                        <span>Profile</span>
                    </motion.button>
                )}

                {onContact && (
                    <motion.button
                        className="btn btn-ghost profile-nav-button"
                        onClick={onContact}
                        aria-label="Contact us"
                        whileTap={{ scale: 0.95 }}
                    >
                        <MessageCircle size={15} />
                        <span>Contact</span>
                    </motion.button>
                )}

                <motion.button
                    className="btn btn-ghost logout-button"
                    onClick={onLogout}
                    aria-label="Logout"
                    whileTap={{ scale: 0.95 }}
                >
                    <LogOut size={15} />
                    Logout
                </motion.button>
            </div>
        </motion.header>
    );
}

export default Header;
