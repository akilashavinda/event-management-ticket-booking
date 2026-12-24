import { apiFetch } from "../api";
import EventImage from "../components/EventImage";
import { useEffect, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, ListFilter, MapPin, Pencil, Search, SlidersHorizontal, Sparkles, Ticket, Video, X } from "lucide-react";
import "../App.css";

function readUser() {
    try { return JSON.parse(localStorage.getItem("user") || "null"); }
    catch { return null; }
}

function Events({ onViewEvent, onWatchRecording }) {
    const [events, setEvents] = useState([]);
    const [message, setMessage] = useState("Loading events...");
    const [page, setPage] = useState(1);
    const [totalEvents, setTotalEvents] = useState(0);
    const [totalPages, setTotalPages] = useState(1);
    const [refreshKey, setRefreshKey] = useState(0);
    const [editingEvent, setEditingEvent] = useState(null);
    const [editTicketTypes, setEditTicketTypes] = useState([]);
    const [editOnlineDetails, setEditOnlineDetails] = useState({ joinUrl: "", streamUrl: "", recordingUrl: "", minimumAttendanceMinutes: 5 });
    const [editEventType, setEditEventType] = useState("In person");
    const [saving, setSaving] = useState(false);
    const [editError, setEditError] = useState("");
    const [search, setSearch] = useState("");
    const [categoryFilter, setCategoryFilter] = useState("all");
    const [eventTypeFilter, setEventTypeFilter] = useState("all");
    const [dateFrom, setDateFrom] = useState("");
    const [dateTo, setDateTo] = useState("");
    const [minPrice, setMinPrice] = useState("");
    const [maxPrice, setMaxPrice] = useState("");
    const [sortOrder, setSortOrder] = useState("popular");
    const currentUser = readUser();
    const canManageEvents = ["organizer", "admin"].includes(String(currentUser?.role || "").toLowerCase());
    useEffect(() => {
        let active = true;
        const timer = window.setTimeout(async () => {
            setMessage("Loading events...");
            try {
                const params = new URLSearchParams({ page: String(page), pageSize: "9", sort: sortOrder });
                if (search.trim()) params.set("search", search.trim());
                if (categoryFilter !== "all") params.set("category", categoryFilter);
                if (eventTypeFilter !== "all") params.set("eventType", eventTypeFilter);
                if (dateFrom) params.set("dateFrom", dateFrom);
                if (dateTo) params.set("dateTo", dateTo);
                if (minPrice !== "") params.set("minPrice", minPrice);
                if (maxPrice !== "") params.set("maxPrice", maxPrice);
                const response = await apiFetch(`/api/events?${params.toString()}`);
                const data = await response.json();
                if (response.ok && Array.isArray(data.events)) {
                    if (!active) return;
                    setEvents(data.events);
                    setTotalEvents(data.total || 0);
                    setTotalPages(data.totalPages || 1);
                    setMessage("");
                } else {
                    if (active) setMessage(data.message || "Failed to load events.");
                }
            } catch (error) {
                console.error("Fetch events error:", error);
                if (active) setMessage("Unable to connect to the server");
            }
        }, search.trim() ? 250 : 0);
        return () => { active = false; window.clearTimeout(timer); };
    }, [page, search, categoryFilter, eventTypeFilter, dateFrom, dateTo, minPrice, maxPrice, sortOrder, refreshKey]);

    const changeFilter = (setter, value) => { setter(value); setPage(1); };
    const clearFilters = () => {
        setSearch(""); setCategoryFilter("all"); setEventTypeFilter("all");
        setDateFrom(""); setDateTo(""); setMinPrice(""); setMaxPrice("");
        setSortOrder("popular"); setPage(1);
    };
    const firstVisiblePage = Math.max(1, Math.min(page - 2, totalPages - 4));
    const pageNumbers = Array.from({ length: Math.min(totalPages, 5) }, (_, index) => firstVisiblePage + index);
    const activeFilterCount = [categoryFilter !== "all", eventTypeFilter !== "all", dateFrom, dateTo, minPrice, maxPrice].filter(Boolean).length;

    const handleDeleteEvent = async (eventId) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this event?"
        );

        if (!confirmed) {
            return;
        }

        try {
            const response = await apiFetch(
                `/api/events/${eventId}`,
                {
                    method: "DELETE"
                }
            );

            const data = await response.json();

            if (response.ok) {
                setEvents((currentEvents) =>
                    currentEvents.filter(
                        (event) => event._id !== eventId
                    )
                );
                setTotalEvents((count) => Math.max(0, count - 1));
                if (events.length === 1 && page > 1) setPage((current) => current - 1);
                setRefreshKey((key) => key + 1);
            } else {
                alert(
                    data.message ||
                    "Failed to delete event"
                );
            }
        } catch (error) {
            console.error(
                "Delete event error:",
                error
            );

            alert(
                "Unable to connect to the server"
            );
        }
    };

    const handleUpdateEvent = async (formEvent) => {
        formEvent.preventDefault();
        setSaving(true);
        setEditError("");
        const form = new FormData(formEvent.currentTarget);
        const updated = Object.fromEntries(form.entries());
        if (["Online", "Hybrid"].includes(updated.eventType)) updated.onlineDetails = { ...editOnlineDetails, minimumAttendanceMinutes: Number(editOnlineDetails.minimumAttendanceMinutes) || 5 };
        updated.ticketTypes = editTicketTypes.map((ticket) => ({ name: ticket.name, price: Number(ticket.price), capacity: Number(ticket.capacity) }));
        try {
            const response = await apiFetch(`/api/events/${editingEvent._id}`, { method: "PUT", body: JSON.stringify(updated) });
            const data = await response.json();
            if (!response.ok) throw new Error(data.message || "Could not update the event.");
            setEvents((current) => current.map((item) => item._id === editingEvent._id ? data.event : item));
            setRefreshKey((key) => key + 1);
            setEditingEvent(null);
        } catch (error) {
            setEditError(error.message || "Unable to connect to the server.");
        } finally {
            setSaving(false);
        }
    };

    const openEditEvent = async (event) => {
        setEditError("");
        setEditingEvent(event);
        setEditEventType(event.eventType || "In person");
        setEditOnlineDetails({ joinUrl: "", streamUrl: "", recordingUrl: "", recordingAccess: "ticket", minimumAttendanceMinutes: 5 });
        setEditTicketTypes(event.ticketTypes?.length ? event.ticketTypes.map((ticket) => ({ ...ticket })) : [{ name: "Standard", price: event.price || 0, capacity: event.capacity || 100, sold: event.ticketsSold || 0 }, { name: "VIP", price: (event.price || 0) * 2, capacity: 0, sold: 0 }, { name: "Early Bird", price: Math.round((event.price || 0) * 0.8), capacity: 0, sold: 0 }]);
        try {
            const response = await apiFetch(`/api/events/${event._id}/manage`);
            const data = await response.json();
            if (!response.ok) throw new Error(data.message || "Could not load event settings.");
            setEditingEvent(data.event);
            setEditEventType(data.event.eventType || "In person");
            setEditOnlineDetails({ joinUrl: "", streamUrl: "", recordingUrl: "", recordingAccess: "ticket", minimumAttendanceMinutes: 5, ...(data.event.onlineDetails || {}) });
        } catch (error) {
            setEditError(error.message || "Could not load online event settings.");
        }
    };

    return (
        <div className="events-page">

            {/* Events */}

            <main className="events-container">

                <section className="discover-hero">
                    <div className="discover-hero-glow" />
                    <div className="discover-hero-copy">
                        <span className="discover-eyebrow"><Sparkles size={14} /> THE MOMENT STARTS HERE</span>
                        <h1>Find your next<br /><span>great moment.</span></h1>
                        <p>From live music to new ideas, discover experiences worth putting on your calendar.</p>
                        <div className="discover-hero-perks"><span><MapPin size={14} /> Local & online</span><span><Ticket size={14} /> Book in a few clicks</span></div>
                    </div>
                    <div className="discover-hero-stat"><span className="discover-stat-icon"><CalendarDays size={18} /></span><small>EVENTS TO EXPLORE</small><strong>{message ? "—" : totalEvents.toLocaleString()}</strong><span>experiences match your search</span><div className="discover-stat-orbit" /></div>
                    <div className="discover-hero-stamp">DISCOVER<br /><b>MORE</b></div>
                </section>


                <section className="discover-search-panel" aria-label="Search and filter events">
                    <div className="discover-filter-heading">
                        <div><span className="discover-section-kicker">YOUR NEXT PLAN</span><h2>Explore experiences</h2><p>Find the right event, at the right place, for your budget.</p></div>
                        <button type="button" className="discover-clear-filters" onClick={clearFilters}><SlidersHorizontal size={15} />{activeFilterCount ? `Clear ${activeFilterCount} filters` : "Clear filters"}</button>
                    </div>
                    <div className="discover-search-row">
                        <label className="events-search"><Search size={18} /><input aria-label="Search by event name, category, or location" value={search} onChange={(event) => changeFilter(setSearch, event.target.value)} placeholder="Search events, categories, or locations…" /></label>
                        <label className="events-select discover-sort"><ListFilter size={16} /><select aria-label="Sort events" value={sortOrder} onChange={(event) => changeFilter(setSortOrder, event.target.value)}><option value="popular">Most popular</option><option value="newest">Newest</option><option value="price">Price: low to high</option></select></label>
                    </div>
                    <div className="discover-filters">
                        <label className="events-select"><select aria-label="Filter by category" value={categoryFilter} onChange={(event) => changeFilter(setCategoryFilter, event.target.value)}><option value="all">All categories</option>{["Music", "Technology", "Sports", "Business", "Education", "Entertainment", "Other"].map((category) => <option key={category} value={category}>{category}</option>)}</select></label>
                        <label className="events-select"><select aria-label="Filter by event type" value={eventTypeFilter} onChange={(event) => changeFilter(setEventTypeFilter, event.target.value)}><option value="all">All event types</option><option>In person</option><option>Online</option><option>Hybrid</option></select></label>
                        <label className="events-date-filter"><CalendarDays size={15} /><span>From</span><input aria-label="Start date" type="date" max={dateTo || undefined} value={dateFrom} onChange={(event) => changeFilter(setDateFrom, event.target.value)} /></label>
                        <label className="events-date-filter"><CalendarDays size={15} /><span>To</span><input aria-label="End date" type="date" min={dateFrom || undefined} value={dateTo} onChange={(event) => changeFilter(setDateTo, event.target.value)} /></label>
                        <label className="events-price-filter"><span>PRICE · LKR</span><div><input aria-label="Minimum price" type="number" min="0" placeholder="Min" value={minPrice} onChange={(event) => changeFilter(setMinPrice, event.target.value)} /><span>to</span><input aria-label="Maximum price" type="number" min={minPrice || 0} placeholder="Max" value={maxPrice} onChange={(event) => changeFilter(setMaxPrice, event.target.value)} /></div></label>
                    </div>
                </section>

                <div className="discover-results-heading"><div><span className="discover-section-kicker">HANDPICKED FOR YOU</span><strong>{message || `${totalEvents.toLocaleString()} events to discover`}</strong></div>{!message && <span className="discover-page-count">Page {page} of {totalPages}</span>}</div>


                <div className="events-grid">

                    {events.map((event) => (

                        <div
                            className="event-card discover-event-card"
                            key={event._id}
                        >

                            {/* Event Image */}

                            <div className="event-card-image discover-event-image">

                                <div className="discover-image-topline"><span className="discover-image-category">{event.category}</span><span className="discover-image-price">{event.hasPublicReplay ? "VIDEO" : Number(event.price || 0) === 0 ? "FREE" : `LKR ${Number(event.price).toLocaleString("en-LK")}`}</span></div>

                                <EventImage src={event.image} alt={event.title} category={event.category} />

                                <div className="event-image-shade" />
                                {!event.hasPublicReplay && Number(event.ticketsSold || 0) > 0 && <span className="discover-popular-badge"><Sparkles size={12} /> {Number(event.ticketsSold).toLocaleString()} tickets booked</span>}

                            </div>


                            {/* Event Content */}

                            <div className="event-card-content">

                                <div className="discover-card-kickers"><span className="discover-card-type">{event.hasPublicReplay ? "Featured video" : event.eventType || "In person"}</span><span className="discover-card-capacity">{event.hasPublicReplay ? "Watch online" : `${Math.max(0, Number(event.availableTickets ?? ((event.capacity || 100) - (event.ticketsSold || 0))))} spots left`}</span></div>

                                <h2>
                                    {event.title}
                                </h2>

                                <p className="event-description">
                                    {event.description}
                                </p>


                                <div className="event-info">

                                    {event.hasPublicReplay ? <div><Video size={14} />Published by {event.recordingSource || event.location}</div> : <><div><CalendarDays size={14} />{new Date(event.date).toLocaleDateString("en-LK", { day: "numeric", month: "short", year: "numeric" })}</div><div><MapPin size={14} />{event.location}</div></>}

                                </div>


                                {/* Actions */}

                                <div className="event-card-actions">

                                    {event.hasPublicReplay && <button className="watch-featured-recording-button" type="button" onClick={() => onWatchRecording?.(event._id)}>▶ Watch featured video</button>}

                                    {!event.hasPublicReplay && <button
                                        className="view-event-button"
                                        onClick={() =>
                                            onViewEvent(
                                                event._id
                                            )
                                        }
                                    >
                                        View Event →
                                    </button>}

                                    {canManageEvents && String(event.organizer?._id || event.organizer) === String(currentUser?.id || currentUser?._id) && (
                                        <button className="delete-event-button event-edit-button" onClick={() => openEditEvent(event)}>
                                            <Pencil size={14} /> Edit
                                        </button>
                                    )}

                                    {canManageEvents && String(event.organizer?._id || event.organizer) === String(currentUser?.id || currentUser?._id) && (
                                        <button
                                            className="delete-event-button"
                                            onClick={() => handleDeleteEvent(event._id)}
                                        >
                                            Delete
                                        </button>
                                    )}

                                </div>

                            </div>

                        </div>

                    ))}

                </div>

                {!message && events.length === 0 && <div className="events-message">No events match these filters. Try widening your date or price range.</div>}

                {!message && totalPages > 1 && <nav className="discover-pagination" aria-label="Event list pages">
                    <button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1}><ChevronLeft size={17} /> Previous</button>
                    <div>{pageNumbers.map((pageNumber) => <button type="button" key={pageNumber} aria-current={pageNumber === page ? "page" : undefined} className={pageNumber === page ? "active" : ""} onClick={() => setPage(pageNumber)}>{pageNumber}</button>)}</div>
                    <button type="button" onClick={() => setPage((current) => Math.min(totalPages, current + 1))} disabled={page >= totalPages}>Next <ChevronRight size={17} /></button>
                </nav>}

            </main>

            {editingEvent && <div className="event-edit-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditingEvent(null); }}>
                <section className="event-edit-dialog" role="dialog" aria-modal="true" aria-labelledby="event-edit-title">
                    <div className="event-edit-heading"><div><span className="heading-label">ORGANIZER TOOLS</span><h2 id="event-edit-title">Edit event</h2><p>Update the details shown to attendees.</p></div><button type="button" aria-label="Close" onClick={() => setEditingEvent(null)}><X size={19} /></button></div>
                    <form className="event-edit-form" onSubmit={handleUpdateEvent}>
                        <label>Event title<input name="title" required maxLength="120" defaultValue={editingEvent.title} /></label>
                        <label>Description<textarea name="description" required maxLength="5000" rows="4" defaultValue={editingEvent.description} /></label>
                        <div className="event-edit-fields">
                            <label>Date and time<input name="date" type="datetime-local" required defaultValue={new Date(new Date(editingEvent.date).getTime() - new Date(editingEvent.date).getTimezoneOffset() * 60000).toISOString().slice(0, 16)} /></label>
                            <label>Category<select name="category" required defaultValue={editingEvent.category}>{["Music", "Technology", "Sports", "Business", "Education", "Entertainment", "Other"].map((category) => <option key={category}>{category}</option>)}</select></label>
                        </div>
                        <div className="event-edit-fields">
                            <label>Location<input name="location" required maxLength="200" defaultValue={editingEvent.location} /></label>
                            <div className="event-edit-capacity"><small>TOTAL TICKETS</small><strong>{editTicketTypes.reduce((sum, ticket) => sum + Number(ticket.capacity || 0), 0).toLocaleString()}</strong></div>
                        </div>
                        <label>Event type<select name="eventType" value={editEventType} onChange={(event) => setEditEventType(event.target.value)}><option>In person</option><option>Online</option><option>Hybrid</option></select></label>
                        {["Online", "Hybrid"].includes(editEventType) && <section className="online-event-setup event-edit-online-setup"><div className="online-event-setup-heading"><span>VIRTUAL EXPERIENCE</span><h3>Online access</h3><p>Only confirmed ticket holders can open these links. Add the replay URL after the event so attendees can watch it from My Bookings.</p></div>
                            <label>Meeting room link<input type="url" value={editOnlineDetails.joinUrl || ""} onChange={(event) => setEditOnlineDetails((current) => ({ ...current, joinUrl: event.target.value }))} placeholder="https://meet.example.com/your-room" /></label>
                            <label>Live stream embed URL<input type="url" value={editOnlineDetails.streamUrl || ""} onChange={(event) => setEditOnlineDetails((current) => ({ ...current, streamUrl: event.target.value }))} placeholder="https://www.youtube.com/embed/..." /></label>
                            <label>Recording URL<input type="url" value={editOnlineDetails.recordingUrl || ""} onChange={(event) => setEditOnlineDetails((current) => ({ ...current, recordingUrl: event.target.value }))} placeholder="https://..." /></label>
                            <label>Recording access<select value={editOnlineDetails.recordingAccess || "ticket"} onChange={(event) => setEditOnlineDetails((current) => ({ ...current, recordingAccess: event.target.value }))}><option value="ticket">Confirmed ticket required</option><option value="public">Free · no booking required</option></select></label>
                            <label>Certificate attendance minutes<input type="number" min="1" max="360" value={editOnlineDetails.minimumAttendanceMinutes || 5} onChange={(event) => setEditOnlineDetails((current) => ({ ...current, minimumAttendanceMinutes: event.target.value }))} /></label>
                        </section>}
                        <div className="edit-ticket-types">
                            <span>Ticket tiers · LKR</span>
                            {editTicketTypes.map((ticket, index) => <div className="edit-ticket-type-row" key={ticket.name}>
                                <strong>{ticket.name}<small>{Number(ticket.sold || 0)} sold</small></strong>
                                <label>Price<input aria-label={`${ticket.name} ticket price`} type="number" min="0" max="10000000" value={ticket.price} onChange={(event) => setEditTicketTypes((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, price: event.target.value } : item))} /></label>
                                <label>Capacity<input aria-label={`${ticket.name} ticket capacity`} type="number" min={ticket.sold || 0} max="100000" value={ticket.capacity} onChange={(event) => setEditTicketTypes((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, capacity: event.target.value } : item))} /></label>
                            </div>)}
                        </div>
                        <label>Image URL<input name="image" type="url" maxLength="2700000" defaultValue={editingEvent.image || ""} placeholder="https://example.com/event.jpg" /></label>
                        {editError && <p className="event-edit-error" role="alert">{editError}</p>}
                        <div className="event-edit-actions"><button type="button" onClick={() => setEditingEvent(null)}>Cancel</button><button type="submit" disabled={saving}>{saving ? "Saving…" : "Save changes"}</button></div>
                    </form>
                </section>
            </div>}
        </div>
    );
}

export default Events;
