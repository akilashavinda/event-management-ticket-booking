import { apiFetch } from "../api";
import EventImage from "../components/EventImage";
import { useEffect, useMemo, useState } from "react";
import {
    ArrowRight,
    CalendarDays,
    CalendarPlus,
    ChartNoAxesCombined,
    MapPin,
    TicketCheck,
    UsersRound,
    Video,
} from "lucide-react";
import "../App.css";

function readUser() {
    try {
        return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
        return null;
    }
}

function OrganizerDashboard({ onCreateEvent, onViewEvent, onOpenOnline }) {
    const user = useMemo(readUser, []);
    const userId = user?.id || user?._id;
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;
        const loadEvents = async () => {
            if (!userId) {
                setError("Please log in to view your organizer dashboard.");
                setLoading(false);
                return;
            }

            try {
                const response = await apiFetch(`/api/events/organizer/${encodeURIComponent(userId)}`);
                const data = await response.json();
                if (!response.ok) throw new Error(data.message || "Could not load your events.");
                if (active) setEvents(Array.isArray(data) ? data : []);
            } catch (requestError) {
                if (active) setError(requestError.message || "Unable to connect to the server.");
            } finally {
                if (active) setLoading(false);
            }
        };

        loadEvents();
        return () => { active = false; };
    }, [userId]);

    const stats = useMemo(() => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const upcoming = events.filter((event) => new Date(event.date) >= today).length;
        return [
            { label: "Total events", value: events.length, icon: CalendarDays, tone: "violet" },
            { label: "Upcoming", value: upcoming, icon: ChartNoAxesCombined, tone: "cyan" },
            { label: "Tickets booked", value: events.reduce((total, event) => total + (event.ticketCount || 0), 0), icon: TicketCheck, tone: "pink" },
            { label: "Confirmed bookings", value: events.reduce((total, event) => total + (event.bookingCount || 0), 0), icon: UsersRound, tone: "green" },
        ];
    }, [events]);

    const organizerName = user?.name?.trim()?.split(/\s+/)[0] || "Organizer";

    return (
        <main className="organizer-dashboard">
            <section className="organizer-dashboard-hero">
                <div className="organizer-dashboard-orb" />
                <div className="organizer-dashboard-welcome">
                    <span className="organizer-dashboard-eyebrow">EVENTHUB FOR ORGANIZERS</span>
                    <h1>Your events,<br /><span>all in one place.</span></h1>
                    <p>Welcome back, {organizerName}. Keep an eye on your events and the people joining you.</p>
                </div>
                <button className="organizer-create-button" onClick={onCreateEvent}><CalendarPlus size={17} /> Create an event</button>
            </section>

            <section className="organizer-dashboard-content">
                <div className="organizer-stat-grid">
                    {stats.map(({ label, value, icon: Icon, tone }) => (
                        <article className="organizer-stat-card" key={label}>
                            <span className={`organizer-stat-icon ${tone}`}><Icon size={18} /></span>
                            <span className="organizer-stat-label">{label}</span>
                            <strong>{loading ? "—" : value.toLocaleString()}</strong>
                        </article>
                    ))}
                </div>

                <div className="organizer-events-heading">
                    <div><span className="organizer-dashboard-eyebrow">YOUR WORKSPACE</span><h2>Manage your events</h2></div>
                    {!loading && events.length > 0 && <span>{events.length} {events.length === 1 ? "event" : "events"}</span>}
                </div>

                {loading ? (
                    <div className="organizer-dashboard-state">Loading your organizer overview…</div>
                ) : error ? (
                    <div className="organizer-dashboard-state error">{error}</div>
                ) : events.length === 0 ? (
                    <div className="organizer-dashboard-empty">
                        <span className="organizer-empty-icon"><CalendarPlus size={22} /></span>
                        <h3>Your first event starts here</h3>
                        <p>Create an event to see bookings, ticket totals, and event details in your dashboard.</p>
                        <button onClick={onCreateEvent}>Create your first event <ArrowRight size={15} /></button>
                    </div>
                ) : (
                    <div className="organizer-event-list">
                        {events.map((event) => {
                            const isUpcoming = new Date(event.date) >= new Date(new Date().setHours(0, 0, 0, 0));
                            return (
                                <article className="organizer-event-row" key={event._id}>
                                    <EventImage src={event.image} alt={`${event.title} event`} category={event.category} className="organizer-event-image" />
                                    <div className="organizer-event-main">
                                        <div className="organizer-event-title-line"><span className="organizer-event-category">{event.category}</span><span className={`organizer-event-status ${isUpcoming ? "upcoming" : "past"}`}>{isUpcoming ? "Upcoming" : "Completed"}</span></div>
                                        <h3>{event.title}</h3>
                                        <div className="organizer-event-meta"><span><CalendarDays size={14} />{event.date ? new Date(event.date).toLocaleDateString() : "Date to be announced"}</span><span><MapPin size={14} />{event.location || "Location to be announced"}</span></div>
                                    </div>
                                    <div className="organizer-event-metrics">
                                        <span><strong>{(event.ticketCount || 0).toLocaleString()}</strong><small>tickets</small></span>
                                        <span><strong>{(event.bookingCount || 0).toLocaleString()}</strong><small>bookings</small></span>
                                    </div>
                                    {["Online", "Hybrid"].includes(event.eventType) && <button className="organizer-open-room" type="button" onClick={() => onOpenOnline?.(event._id)}><Video size={14} /> Virtual room</button>}
                                    <button className="organizer-event-open" onClick={() => onViewEvent(event._id)} aria-label={`View ${event.title}`}><ArrowRight size={17} /></button>
                                </article>
                            );
                        })}
                    </div>
                )}
            </section>
        </main>
    );
}

export default OrganizerDashboard;
