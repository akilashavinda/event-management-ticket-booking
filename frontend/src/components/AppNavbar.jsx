import { useEffect, useRef, useState } from "react";
import { CalendarPlus, ChevronDown, Compass, Shapes, Home, LogIn, LogOut, Menu, MessageCircle, Settings, TicketCheck, UserRound, X, ScanLine } from "lucide-react";
import "../App.css";

function AppNavbar({ page, isAuthenticated, isOrganizer, onNavigate, onLogout }) {
    const [menuOpen, setMenuOpen] = useState(false);
    const [moreOpen, setMoreOpen] = useState(false);
    const navbarRef = useRef(null);

    useEffect(() => {
        const handleOutsideClick = (event) => {
            if (!navbarRef.current?.contains(event.target)) setMoreOpen(false);
        };
        const handleKeyDown = (event) => {
            if (event.key === "Escape") setMoreOpen(false);
        };
        document.addEventListener("mousedown", handleOutsideClick);
        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("mousedown", handleOutsideClick);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, []);

    const links = isAuthenticated
        ? [
            { label: "Home", icon: Home, page: "home" },
            { label: "Discover", icon: Compass, page: "events" },
            { label: "Categories", icon: Shapes, page: "categories" },
            { label: "Contact", icon: MessageCircle, page: "contact" },
        ]
        : [
            { label: "Explore events", icon: Compass, page: "events" },
            { label: "Categories", icon: Shapes, page: "categories" },
            { label: "Contact", icon: MessageCircle, page: "contact" },
        ];

    const activePage = page === "category-detail" ? "categories" : page === "event-details" ? "events" : page;
    const morePageIsActive = ["organizer-dashboard", "organizer-check-in", "create-event", "my-bookings"].includes(page);
    const showLogout = isAuthenticated && page !== "landing";
    const goTo = (nextPage) => {
        setMenuOpen(false);
        setMoreOpen(false);
        onNavigate(nextPage);
    };

    return (
        <header className="site-navbar" ref={navbarRef}>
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
                <div className="site-more-wrap">
                    <button
                        className={`site-more-toggle ${moreOpen ? "is-open" : ""} ${morePageIsActive ? "is-active" : ""}`}
                        type="button"
                        onClick={() => setMoreOpen((open) => !open)}
                        aria-expanded={moreOpen}
                        aria-controls="site-more-panel"
                    >
                        More <ChevronDown size={15} />
                    </button>
                    {moreOpen && (
                        <div className="site-more-panel" id="site-more-panel">
                            <span className="site-more-panel-kicker">MORE FROM EVENTHUB</span>
                            <strong>More options</strong>
                            <div className="site-more-options">
                                {isAuthenticated && isOrganizer && (
                                    <button type="button" onClick={() => goTo("organizer-dashboard")}>
                                        <span className="site-more-option-icon"><UserRound size={16} /></span>
                                        <span>Organizer dashboard<small>Track your events and bookings</small></span>
                                    </button>
                                )}
                                {isAuthenticated && isOrganizer && (
                                    <button type="button" onClick={() => goTo("create-event")}>
                                        <span className="site-more-option-icon"><CalendarPlus size={16} /></span>
                                        <span>Create event<small>Host your own experience</small></span>
                                    </button>
                                )}
                                {isAuthenticated && isOrganizer && (
                                    <button type="button" onClick={() => goTo("organizer-check-in")}>
                                        <span className="site-more-option-icon"><ScanLine size={16} /></span>
                                        <span>Ticket check-in<small>Scan and validate guest tickets</small></span>
                                    </button>
                                )}
                                <button type="button" onClick={() => goTo(isAuthenticated ? "my-bookings" : "login")}>
                                    <span className="site-more-option-icon"><TicketCheck size={16} /></span>
                                    <span>My bookings<small>{isAuthenticated ? "View your reservations" : "Log in to view reservations"}</small></span>
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </nav>

            <div className="site-nav-actions">
                {isAuthenticated && (
                    <button className={`site-settings-button ${page === "settings" ? "is-active" : ""}`} onClick={() => goTo("settings")} aria-label="Settings" title="Settings">
                        <Settings size={17} />
                    </button>
                )}
                {showLogout ? (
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
