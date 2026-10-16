import { useState } from "react";
import { CalendarPlus, Compass, LogIn, LogOut, Menu, MessageCircle, TicketCheck, UserRound, X } from "lucide-react";
import "../App.css";

function AppNavbar({ page, isAuthenticated, onNavigate, onLogout }) {
    const [menuOpen, setMenuOpen] = useState(false);

    const links = isAuthenticated
        ? [
            { label: "Discover", icon: Compass, page: "events" },
            { label: "My bookings", icon: TicketCheck, page: "my-bookings" },
            { label: "Create event", icon: CalendarPlus, page: "create-event" },
            { label: "My profile", icon: UserRound, page: "profile" },
            { label: "Contact", icon: MessageCircle, page: "contact" },
        ]
        : [
            { label: "Explore events", icon: Compass, page: "events" },
            { label: "Host an event", icon: CalendarPlus, page: "create-event" },
            { label: "Contact", icon: MessageCircle, page: "contact" },
        ];

    const activePage = page === "event-details" || page === "home" ? "events" : page;
    const goTo = (nextPage) => {
        setMenuOpen(false);
        onNavigate(nextPage);
    };

    return (
        <header className="site-navbar">
            <button className="site-brand" onClick={() => goTo(isAuthenticated ? "home" : "landing")} aria-label="EventHub home">
                <span className="site-brand-mark">E</span>
                <span className="site-brand-copy"><strong>EventHub</strong><small>LIVE THE MOMENT</small></span>
            </button>

            <nav className={`site-nav-links ${menuOpen ? "is-open" : ""}`} aria-label="Main navigation">
                {links.map(({ label, icon: Icon, page: targetPage }) => (
                    <button
                        key={targetPage}
                        className={activePage === targetPage ? "is-active" : ""}
                        aria-current={activePage === targetPage ? "page" : undefined}
                        onClick={() => goTo(targetPage)}
                    >
                        <Icon size={16} /> {label}
                    </button>
                ))}
            </nav>

            <div className="site-nav-actions">
                {isAuthenticated ? (
                    <button className="site-logout-button" onClick={onLogout}><LogOut size={16} /><span>Log out</span></button>
                ) : (
                    <button className="site-login-button" onClick={() => goTo("login")}><span>Log in</span><LogIn size={16} /></button>
                )}
                <button className="site-menu-toggle" onClick={() => setMenuOpen((open) => !open)} aria-label={menuOpen ? "Close navigation" : "Open navigation"} aria-expanded={menuOpen}>
                    {menuOpen ? <X size={19} /> : <Menu size={19} />}
                </button>
            </div>
        </header>
    );
}

export default AppNavbar;
