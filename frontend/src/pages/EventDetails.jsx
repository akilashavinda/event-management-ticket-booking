import { apiFetch } from "../api";
import EventImage from "../components/EventImage";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Armchair, Check, RefreshCw, X } from "lucide-react";
import "../App.css";

function EventDetails({ eventId }) {
    const [event, setEvent] = useState(null);
    const [message, setMessage] = useState("Loading event...");
    const [quantity, setQuantity] = useState(1);
    const [bookingMessage, setBookingMessage] = useState("");
    const [ticketTypes, setTicketTypes] = useState([]);
    const [selectedTicketType, setSelectedTicketType] = useState("Standard");
    const [bookingInProgress, setBookingInProgress] = useState(false);
    const [availabilityUpdatedAt, setAvailabilityUpdatedAt] = useState(null);
    const [occupiedSeats, setOccupiedSeats] = useState([]);
    const [seatPickerOpen, setSeatPickerOpen] = useState(false);
    const [selectedSeats, setSelectedSeats] = useState([]);
    const [seatLimits, setSeatLimits] = useState({});
    const idempotencyKey = useRef("");

    useEffect(() => {
        setMessage("Loading event...");
        setEvent(null);
        setTicketTypes([]);
        const fetchEvent = async () => {
            try {
                const response = await apiFetch(
                    `/api/events/${eventId}`
                );

                const data = await response.json();

                if (response.ok) {
                    setEvent(data);
                    setTicketTypes(Array.isArray(data.ticketTypes) ? data.ticketTypes : []);
                    setMessage("");
                } else {
                    setMessage("Event not found");
                }
            } catch (error) {
                console.error("Fetch event error:", error);
                setMessage("Unable to connect to the server");
            }
        };

        if (eventId) {
            fetchEvent();
        } else {
            setMessage("No event selected");
        }
    }, [eventId]);

    useEffect(() => {
        setQuantity(1);
        setSelectedTicketType("Standard");
        setBookingMessage("");
        setAvailabilityUpdatedAt(null);
        setOccupiedSeats([]);
        setSeatPickerOpen(false);
        setSelectedSeats([]);
        idempotencyKey.current = "";
    }, [eventId]);

    useEffect(() => {
        if (!eventId) return undefined;
        let active = true;
        const refreshAvailability = async () => {
            try {
                const response = await apiFetch(`/api/events/${eventId}/availability`);
                if (!response.ok) return;
                const availability = await response.json();
                if (!active) return;
                setTicketTypes(Array.isArray(availability.ticketTypes) ? availability.ticketTypes : []);
                setOccupiedSeats(Array.isArray(availability.occupiedSeats) ? availability.occupiedSeats : []);
                setEvent((current) => current ? { ...current, ...availability } : current);
                setAvailabilityUpdatedAt(new Date());
            } catch {
                // Keep the last known inventory visible when a brief refresh fails.
            }
        };
        refreshAvailability();
        const intervalId = window.setInterval(refreshAvailability, 5000);
        window.addEventListener("focus", refreshAvailability);
        return () => {
            active = false;
            window.clearInterval(intervalId);
            window.removeEventListener("focus", refreshAvailability);
        };
    }, [eventId]);

    const availableTickets = ticketTypes.reduce((sum, ticket) => sum + Math.max(0, Number(ticket.capacity || 0) - Number(ticket.sold || 0)), 0);
    const selectedTier = ticketTypes.find((ticket) => ticket.name === selectedTicketType);
    const selectedAvailability = selectedTier ? Math.max(0, Number(selectedTier.capacity || 0) - Number(selectedTier.sold || 0)) : 0;
    const maxBookingQuantity = Math.min(10, selectedAvailability);
    const createRequestId = () => window.crypto?.randomUUID?.() || "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (char) => {
        const random = Math.floor(Math.random() * 16);
        return (char === "x" ? random : (random & 0x3) | 0x8).toString(16);
    });

    useEffect(() => {
        setQuantity((current) => Math.max(1, Math.min(current, Math.max(1, maxBookingQuantity))));
    }, [selectedTicketType, maxBookingQuantity]);

    useEffect(() => {
        if (!occupiedSeats.length) return;
        setSelectedSeats((current) => current.filter((seat) => !occupiedSeats.includes(seat)));
    }, [occupiedSeats]);

    const openSeatPicker = () => {
        let loggedInUser = null;
        try { loggedInUser = JSON.parse(localStorage.getItem("user") || "null"); } catch { loggedInUser = null; }
        if (!loggedInUser) {
            setBookingMessage("Please log in before booking tickets.");
            return;
        }
        if (!selectedTier || selectedAvailability < quantity) {
            setBookingMessage("That ticket tier no longer has enough tickets. Choose another tier or quantity.");
            return;
        }
        setSelectedSeats([]);
        setSeatLimits(Object.fromEntries(ticketTypes.map((ticket) => [ticket.name, 120])));
        setBookingMessage("");
        setSeatPickerOpen(true);
    };

    const handleBookTickets = async () => {
        let loggedInUser = null;
        try { loggedInUser = JSON.parse(localStorage.getItem("user") || "null"); } catch { loggedInUser = null; }
        if (!loggedInUser) return setBookingMessage("Please log in before booking tickets.");
        if (!selectedTier || selectedAvailability < quantity) {
            setBookingMessage("That ticket tier no longer has enough tickets. Choose another tier or quantity.");
            return;
        }
        const needsSeats = event.eventType !== "Online";
        if (needsSeats && selectedSeats.length !== quantity) {
            setBookingMessage(`Select exactly ${quantity} seat${quantity === 1 ? "" : "s"} to continue.`);
            return;
        }

        if (bookingInProgress) return;
        setBookingInProgress(true);
        setBookingMessage("");
        if (!idempotencyKey.current) idempotencyKey.current = createRequestId();
        try {
            const response = await apiFetch(
                "/api/bookings",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        user: loggedInUser.id,
                        event: event._id,
                        quantity,
                        ticketType: selectedTicketType,
                        seats: needsSeats ? selectedSeats : [],
                        idempotencyKey: idempotencyKey.current
                    })
                }
            );

            const data = await response.json();

            if (response.ok) {
                setBookingMessage(`Successfully booked ${quantity} ${selectedTicketType} ticket${quantity > 1 ? "s" : ""}!`);
                setOccupiedSeats((current) => [...new Set([...current, ...selectedSeats])]);
                setSeatPickerOpen(false);
                setSelectedSeats([]);
                idempotencyKey.current = "";
                try {
                    const availabilityResponse = await apiFetch(`/api/events/${event._id}/availability`);
                    if (availabilityResponse.ok) {
                        const availability = await availabilityResponse.json();
                        setTicketTypes(availability.ticketTypes || []);
                        setOccupiedSeats(availability.occupiedSeats || []);
                        setEvent((current) => current ? { ...current, ...availability } : current);
                        setAvailabilityUpdatedAt(new Date());
                    }
                } catch { /* the five-second refresh will update inventory */ }
            } else {
                setBookingMessage(data.message || "Failed to book tickets");
                idempotencyKey.current = "";
            }
        } catch (error) {
            console.error("Booking error:", error);

            setBookingMessage(
                "Unable to connect to the server"
            );
        } finally {
            setBookingInProgress(false);
        }
    };

    if (message) {
        return (
            <div className="event-details-page">
<div className="events-message">
                    {message}
                </div>

            </div>
        );
    }

    return (
        <div className="event-details-page">
<section className="event-details-hero">

                <EventImage src={event.image} alt={event.title} category={event.category} />

                <div className="event-details-hero-overlay"></div>

                <div className="event-details-hero-content">

                    <span className="event-details-category">
                        {event.category}
                    </span>

                    <h1>
                        {event.title}
                    </h1>

                    <p>
                        {event.description}
                    </p>

                </div>

            </section>


            <main className="event-details-container">

                <div className="event-details-main">

                    <section className="event-details-section">

                        <span className="details-label">
                            ABOUT THE EVENT
                        </span>

                        <h2>
                            Where experiences become memories.
                        </h2>

                        <p>
                            {event.description}
                        </p>

                        <p>
                            Discover the details of this event and
                            experience an opportunity to connect,
                            learn, explore, and enjoy an unforgettable
                            event with the community.
                        </p>

                    </section>


                    <section className="event-details-section">

                        <span className="details-label">
                            EVENT INFORMATION
                        </span>

                        <div className="event-detail-info-grid">

                            <div className="event-detail-info-item">

                                <span className="info-icon">
                                    ◷
                                </span>

                                <div>

                                    <small>
                                        DATE
                                    </small>

                                    <strong>
                                        {new Date(
                                            event.date
                                        ).toLocaleDateString(
                                            "en-GB",
                                            {
                                                day: "2-digit",
                                                month: "long",
                                                year: "numeric"
                                            }
                                        )}
                                    </strong>

                                </div>

                            </div>


                            <div className="event-detail-info-item">

                                <span className="info-icon">
                                    ⌖
                                </span>

                                <div>

                                    <small>
                                        LOCATION
                                    </small>

                                    <strong>
                                        {event.location}
                                    </strong>

                                </div>

                            </div>


                            <div className="event-detail-info-item">

                                <span className="info-icon">
                                    ✦
                                </span>

                                <div>

                                    <small>
                                        CATEGORY
                                    </small>

                                    <strong>
                                        {event.category}
                                    </strong>

                                </div>

                            </div>


                            <div className="event-detail-info-item">

                                <span className="info-icon">
                                    ◉
                                </span>

                                <div>

                                    <small>
                                        ORGANIZER
                                    </small>

                                    <strong>
                                        {event.organizer?.name ||
                                            "Event Organizer"}
                                    </strong>

                                </div>

                            </div>

                        </div>

                    </section>

                </div>


                <aside className="event-ticket-card">

                    <span className="ticket-card-label">
                        READY TO JOIN?
                    </span>

                    <h2>
                        Your next experience starts here.
                    </h2>

                    <p>
                        Reserve your tickets and secure your place
                        at this event.
                    </p>

                    <div className="ticket-card-divider"></div>


                    <div className="ticket-card-row">

                        <span>
                            Event
                        </span>

                        <strong>
                            {event.title}
                        </strong>

                    </div>


                    <div className="ticket-card-row">

                        <span>
                            Date
                        </span>

                        <strong>
                            {new Date(
                                event.date
                            ).toLocaleDateString(
                                "en-GB",
                                {
                                    day: "2-digit",
                                    month: "short",
                                    year: "numeric"
                                }
                            )}
                        </strong>

                    </div>


                    <div className="ticket-card-row">

                        <span>
                            Location
                        </span>

                        <strong>
                            {event.location}
                        </strong>

                    </div>

                    <div className="ticket-card-row">
                        <span>Event type</span>
                        <strong>{event.eventType || "In person"}</strong>
                    </div>

                    <div className="ticket-card-row">
                        <span>Ticket price</span>
                        <strong>{!selectedTier || Number(selectedTier.price || 0) === 0 ? "Free" : `LKR ${Number(selectedTier.price).toLocaleString("en-LK")}`}</strong>
                    </div>

                    <div className="ticket-availability-heading"><span>Choose your ticket</span><small><i /> Live availability · refreshes every 5 sec</small></div>

                    <div className="ticket-type-options" role="radiogroup" aria-label="Ticket type">
                        {ticketTypes.map((ticket) => {
                            const remaining = Math.max(0, Number(ticket.capacity || 0) - Number(ticket.sold || 0));
                            const soldOut = remaining < 1;
                            const active = ticket.name === selectedTicketType;
                            const soldPercent = ticket.capacity ? Math.min(100, Math.round((ticket.sold / ticket.capacity) * 100)) : 0;
                            return <button key={ticket.name} type="button" role="radio" aria-checked={active} disabled={soldOut} className={`ticket-type-option ${active ? "selected" : ""} ${soldOut ? "sold-out" : ""}`} onClick={() => { setSelectedTicketType(ticket.name); setQuantity(1); setBookingMessage(""); idempotencyKey.current = ""; }}>
                                <span className="ticket-type-option-top"><strong>{ticket.name}</strong>{active && <Check size={15} />}</span>
                                <span className="ticket-type-price">{Number(ticket.price || 0) === 0 ? "Free" : `LKR ${Number(ticket.price).toLocaleString("en-LK")}`}</span>
                                <span className="ticket-type-stock">{soldOut ? "Sold out" : `${remaining} available`}</span>
                                <span className="ticket-type-progress"><i style={{ width: `${soldPercent}%` }} /></span>
                            </button>;
                        })}
                    </div>


                    <div className="ticket-quantity-section">

                        <span className="ticket-quantity-label">{availableTickets < 1 ? "SOLD OUT" : `${selectedAvailability} ${selectedTicketType.toUpperCase()} TICKETS AVAILABLE`}</span>

                        <div className="ticket-quantity-control">

                                    <button
                                type="button"
                                        disabled={quantity <= 1}
                                onClick={() =>
                                    setQuantity((current) =>
                                        Math.max(
                                            1,
                                            current - 1
                                        )
                                    )
                                }
                            >
                                −
                            </button>

                            <span>
                                {quantity}
                            </span>

                                    <button
                                type="button"
                                        disabled={quantity >= maxBookingQuantity}
                                onClick={() =>
                                    setQuantity(
                                        (current) =>
                                            Math.min(maxBookingQuantity, current + 1)
                                    )
                                }
                            >
                                +
                            </button>

                        </div>

                    </div>


                    <button
                        className="event-details-button"
                        onClick={event.eventType === "Online" ? handleBookTickets : openSeatPicker}
                        disabled={availableTickets < 1 || selectedAvailability < 1 || bookingInProgress}
                    >
                        {availableTickets < 1 ? "Sold out" : selectedAvailability < 1 ? "Tier sold out" : event.eventType === "Online" ? "Book online ticket" : "Choose seats"}

                        <span>
                            →
                        </span>

                    </button>


                    {bookingMessage && (

                        <div className="booking-message">
                            {bookingMessage}
                        </div>

                    )}

                    <div className="ticket-availability-updated"><RefreshCw size={12} />{availabilityUpdatedAt ? `Availability updated ${availabilityUpdatedAt.toLocaleTimeString()}` : "Checking live availability…"}</div>


                    <div className="ticket-secure">

                        <span>
                            ✓
                        </span>

                        Secure ticket booking

                    </div>

                </aside>

            </main>

            {seatPickerOpen && createPortal(
                <div className="seat-picker-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !bookingInProgress) setSeatPickerOpen(false); }}>
                <section className="seat-picker-dialog" role="dialog" aria-modal="true" aria-labelledby="seat-picker-title">
                    <header className="seat-picker-header">
                        <div><span className="seat-picker-kicker">YOUR NIGHT, YOUR VIEW</span><h2 id="seat-picker-title">Choose your seats</h2><p>{event.title} <span>·</span> {quantity} ticket{quantity === 1 ? "" : "s"}</p></div>
                        <button type="button" className="seat-picker-close" aria-label="Close seat selection" onClick={() => setSeatPickerOpen(false)} disabled={bookingInProgress}><X size={18} /></button>
                    </header>
                    <div className="seat-picker-legend"><span><i className="available" />Available</span><span><i className="selected" />Selected</span><span><i className="occupied" />Occupied</span></div>
                    <div className="seat-map-scroll">
                        <div className="seat-stage"><span>STAGE</span></div>
                        <div className="seat-sections">
                            {[...ticketTypes].sort((a, b) => ["VIP", "Standard", "Early Bird"].indexOf(a.name) - ["VIP", "Standard", "Early Bird"].indexOf(b.name)).map((ticket) => {
                                const prefix = ticket.name === "Standard" ? "STD" : ticket.name === "VIP" ? "VIP" : "EB";
                                const seatCapacity = Math.max(0, Number(ticket.capacity || 0));
                                const shown = Math.min(seatCapacity, seatLimits[ticket.name] || 120);
                                const currentOccupied = occupiedSeats.filter((seat) => seat.startsWith(`${prefix}-`));
                                const legacyOccupied = Math.max(0, Number(ticket.sold || 0) - currentOccupied.length);
                                const syntheticOccupied = new Set(Array.from({ length: Math.min(legacyOccupied, seatCapacity) }, (_, index) => `${prefix}-${String(index + 1).padStart(6, "0")}`));
                                return <section className={`seat-zone seat-zone-${prefix.toLowerCase()} ${ticket.name === selectedTicketType ? "active" : ""}`} key={ticket.name}>
                                    <div className="seat-zone-heading"><div><span className="seat-zone-dot" /><strong>{ticket.name}</strong><small>{Math.max(0, seatCapacity - Number(ticket.sold || 0))} available</small></div><b>{Number(ticket.price || 0) === 0 ? "FREE" : `LKR ${Number(ticket.price).toLocaleString("en-LK")}`}</b></div>
                                    {seatCapacity === 0 ? <p className="seat-zone-empty">No seats configured for this section.</p> : <>
                                        <div className="seat-grid" role="group" aria-label={`${ticket.name} seats`}>
                                            {Array.from({ length: shown }, (_, index) => {
                                                const seatId = `${prefix}-${String(index + 1).padStart(6, "0")}`;
                                                const isOccupied = occupiedSeats.includes(seatId) || syntheticOccupied.has(seatId);
                                                const isSelected = selectedSeats.includes(seatId);
                                                return <button type="button" key={seatId} aria-label={`${ticket.name} seat ${index + 1}${isOccupied ? ", occupied" : isSelected ? ", selected" : ", available"}`} title={`${ticket.name} · ${seatId}`} disabled={isOccupied || bookingInProgress} className={`seat-chip ${isOccupied ? "occupied" : isSelected ? "selected" : "available"}`} onClick={() => {
                                                    if (ticket.name !== selectedTicketType) {
                                                        setSelectedTicketType(ticket.name);
                                                        setQuantity(1);
                                                        setSelectedSeats([seatId]);
                                                        idempotencyKey.current = "";
                                                        return;
                                                    }
                                                    const next = selectedSeats.includes(seatId) ? selectedSeats.filter((seat) => seat !== seatId) : selectedSeats.length < 10 ? [...selectedSeats, seatId] : selectedSeats;
                                                    setSelectedSeats(next);
                                                    setQuantity(Math.max(1, next.length));
                                                }}><Armchair size={15} /><span>{index + 1}</span></button>;
                                            })}
                                        </div>
                                        {shown < seatCapacity && <button type="button" className="seat-show-more" onClick={() => setSeatLimits((current) => ({ ...current, [ticket.name]: Math.min(seatCapacity, shown + 120) }))}>Show more seats <span>({shown} of {seatCapacity})</span></button>}
                                    </>}
                                </section>;
                            })}
                        </div>
                    </div>
                    <footer className="seat-picker-footer">
                        <div><span>{selectedSeats.length} of {quantity} selected</span><small>{selectedSeats.length ? selectedSeats.join(" · ") : "Select seats from one ticket section"}</small></div>
                        {bookingMessage && <p className="seat-picker-error" role="alert">{bookingMessage}</p>}
                        <button type="button" className="seat-confirm-button" disabled={bookingInProgress || selectedSeats.length !== quantity} onClick={handleBookTickets}>{bookingInProgress ? "Securing seats…" : `Confirm ${selectedSeats.length || quantity} seat${(selectedSeats.length || quantity) === 1 ? "" : "s"}`}<span>→</span></button>
                    </footer>
                </section>
                </div>,
                document.body
            )}

        </div>
    );
}

export default EventDetails;

