import { useMemo } from "react";
import {
    ArrowRight,
    ArrowUpRight,
    AtSign,
    CalendarPlus,
    Compass,
    Fingerprint,
    ShieldCheck,
    Sparkles,
    TicketCheck,
    UserRound,
} from "lucide-react";
import "../App.css";

function Profile({ onViewEvents, onViewBookings, onCreateEvent }) {
    const user = useMemo(() => {
        try {
            return JSON.parse(localStorage.getItem("user") || "null");
        } catch {
            return null;
        }
    }, []);

    const name = user?.name?.trim() || "EventHub member";
    const initials = name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0].toUpperCase())
        .join("");
    const accountType = user?.role
        ? user.role.charAt(0).toUpperCase() + user.role.slice(1)
        : "Customer";

    const details = [
        { icon: UserRound, label: "Full name", value: name },
        { icon: AtSign, label: "Email address", value: user?.email || "Not available" },
        { icon: ShieldCheck, label: "Account type", value: accountType },
        { icon: Fingerprint, label: "Member ID", value: user?.id || "Not available", compact: true },
    ];

    const shortcuts = [
        { icon: TicketCheck, title: "My bookings", description: "Your tickets and upcoming plans", action: onViewBookings },
        { icon: Compass, title: "Explore events", description: "Find your next great experience", action: onViewEvents },
        { icon: CalendarPlus, title: "Create an event", description: "Bring people together", action: onCreateEvent },
    ];

    return (
        <div className="profile-page">
            <main className="profile-container">
                <div className="profile-page-heading">
                    <div>
                        <span className="profile-eyebrow"><Sparkles size={13} /> YOUR EVENTHUB SPACE</span>
                        <h1>Your profile</h1>
                        <p>Keep your account details and event plans close at hand.</p>
                    </div>
                    <span className="profile-account-status"><span /> Account active</span>
                </div>

                <div className="profile-dashboard-grid">
                    <section className="profile-identity-card" aria-label="Member overview">
                        <div className="profile-identity-glow" />
                        <div className="profile-identity-topline"><span>MEMBER OVERVIEW</span><Sparkles size={17} /></div>
                        <div className="profile-identity-content">
                            <div className="profile-avatar" aria-hidden="true">{initials || "E"}</div>
                            <div>
                                <span className="profile-member-label">WELCOME TO EVENTHUB</span>
                                <h2>{name}</h2>
                                <span className="profile-role"><ShieldCheck size={14} /> {accountType} account</span>
                            </div>
                        </div>
                        <div className="profile-identity-foot">
                            <span>Discover experiences made for you.</span>
                            <button onClick={onViewEvents} aria-label="Explore events"><ArrowUpRight size={18} /></button>
                        </div>
                    </section>

                    <section className="profile-details-card" aria-labelledby="profile-details-title">
                        <div className="profile-section-heading">
                            <div><span className="profile-eyebrow">ACCOUNT</span><h2 id="profile-details-title">Your details</h2></div>
                            <span className="profile-details-mark"><UserRound size={17} /></span>
                        </div>
                        <div className="profile-details-list">
                            {details.map(({ icon: Icon, label, value, compact }) => (
                                <div className="profile-detail-row" key={label}>
                                    <span className="profile-detail-icon"><Icon size={17} /></span>
                                    <span className="profile-detail-copy"><small>{label}</small><strong className={compact ? "profile-id-value" : ""}>{value}</strong></span>
                                </div>
                            ))}
                        </div>
                    </section>
                </div>

                <section className="profile-shortcuts-section" aria-labelledby="profile-shortcuts-title">
                    <div className="profile-shortcuts-heading">
                        <div><span className="profile-eyebrow">MAKE THE MOST OF EVENTHUB</span><h2 id="profile-shortcuts-title">Your next move</h2></div>
                        <span>Everything you need, one click away</span>
                    </div>
                    <div className="profile-actions">
                        {shortcuts.map(({ icon: Icon, title, description, action }) => (
                            <button onClick={action} key={title}>
                                <span className="profile-action-icon"><Icon size={19} /></span>
                                <span className="profile-action-copy"><strong>{title}</strong><small>{description}</small></span>
                                <ArrowRight className="profile-action-arrow" size={17} />
                            </button>
                        ))}
                    </div>
                </section>
            </main>
        </div>
    );
}

export default Profile;
