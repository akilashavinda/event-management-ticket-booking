import { apiFetch } from "../api";
import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { ArrowUpRight, Maximize2, X } from "lucide-react";
import EventImage from "../components/EventImage";
import "../App.css";

function MyBookings({ onViewEvent, onJoinOnline }) {
    const [bookings, setBookings] = useState([]);
    const [message, setMessage] = useState("Loading your bookings...");
    const [cancellingId, setCancellingId] = useState(null);
    const [expandedTicket, setExpandedTicket] = useState(null);
    const [now, setNow] = useState(Date.now());

    // Get the logged-in user
    const loggedInUser = JSON.parse(
        localStorage.getItem("user")
    );

    const userId = loggedInUser?.id;
    const pastOnlineRecordings = bookings.filter((booking) => {
        const event = booking.event;
        return booking.status === "confirmed"
            && ["Online", "Hybrid"].includes(event?.eventType)
            && Boolean(event?.onlineDetails?.recordingUrl)
            && now > new Date(event.date).getTime() + 12 * 60 * 60 * 1000;
    }).sort((first, second) => new Date(second.event.date) - new Date(first.event.date));

    useEffect(() => {
        if (!expandedTicket) return undefined;
        const closeOnEscape = (event) => { if (event.key === "Escape") setExpandedTicket(null); };
        window.addEventListener("keydown", closeOnEscape);
        return () => window.removeEventListener("keydown", closeOnEscape);
    }, [expandedTicket]);

    useEffect(() => {
        const timer = window.setInterval(() => setNow(Date.now()), 30000);
        return () => window.clearInterval(timer);
    }, []);

    useEffect(() => {
        if (!userId) {
            setMessage("Please login to view your bookings.");
            return;
        }

        const fetchBookings = async () => {
            try {
                const response = await apiFetch(
                    `/api/bookings/user/${userId}`
                );

                const data = await response.json();

                if (response.ok) {
                    setBookings(data);
                    setMessage("");
                } else {
                    setMessage("Unable to load bookings");
                }
            } catch (error) {
                console.error(
                    "Fetch bookings error:",
                    error
                );

                setMessage(
                    "Unable to connect to the server"
                );
            }
        };

        fetchBookings();
    }, [userId]);

    // Cancel booking
    const handleCancelBooking = async (bookingId) => {
        const confirmed = window.confirm(
            "Are you sure you want to cancel this booking?"
        );

        if (!confirmed) {
            return;
        }

        setCancellingId(bookingId);

        try {
            const response = await apiFetch(
                `/api/bookings/${bookingId}`,
                {
                    method: "DELETE"
                }
            );

            const data = await response.json();

            if (response.ok) {
                setBookings((currentBookings) =>
                    currentBookings.filter((booking) => booking._id !== bookingId)
                );
            } else {
                alert(
                    data.message ||
                    "Failed to cancel booking"
                );
            }
        } catch (error) {
            console.error(
                "Cancel booking error:",
                error
            );

            alert(
                "Unable to connect to the server"
            );
        } finally {
            setCancellingId(null);
        }
    };

    return (
        <div className="my-bookings-page">

            {/* Hero */}

            <section className="my-bookings-hero">

                <span className="my-bookings-eyebrow">
                    YOUR EXPERIENCES
                </span>

                <h1>
                    My Bookings
                </h1>

                <p>
                    Keep track of the events you've reserved
                    and get ready for your next experience.
                </p>

            </section>


            {/* Content */}

            <main className="my-bookings-container">

                {pastOnlineRecordings.length > 0 && <section className="past-recordings-section" aria-labelledby="past-recordings-title">
                    <div className="past-recordings-heading"><div><span>YOUR ONLINE EVENT LIBRARY</span><h2 id="past-recordings-title">Past event recordings</h2><p>Rewatch sessions you attended. Your booking keeps each replay private.</p></div><span className="past-recordings-count">{pastOnlineRecordings.length} {pastOnlineRecordings.length === 1 ? "replay" : "replays"}</span></div>
                    <div className="past-recordings-list">{pastOnlineRecordings.map((booking) => <article className="past-recording-card" key={booking._id}>
                        <EventImage src={booking.event.image} alt={booking.event.title} category={booking.event.category} />
                        <div><span>{booking.event.category} · {new Date(booking.event.date).toLocaleDateString("en-LK", { day: "numeric", month: "short", year: "numeric" })}</span><h3>{booking.event.title}</h3><small>{booking.ticketType || "Online ticket"}</small></div>
                        <button type="button" onClick={() => onJoinOnline?.(booking.event._id)}>Watch recording <ArrowUpRight size={15} /></button>
                    </article>)}</div>
                </section>}

                {message ? (

                    <div className="bookings-message">
                        {message}
                    </div>

                ) : bookings.length === 0 ? (

                    <div className="empty-bookings">

                        <div className="empty-bookings-icon">
                            ✦
                        </div>

                        <h2>
                            No bookings yet
                        </h2>

                        <p>
                            Your booked events will appear here.
                        </p>

                    </div>

                ) : (

                    <div className="bookings-grid">

                        {bookings.map((booking) => (

                            <article
                                className="booking-card"
                                key={booking._id}
                            >

                                {/* Event Image */}

                                <div className="booking-card-image">

                                    <EventImage src={booking.event?.image} alt={booking.event?.title || "Booked event"} category={booking.event?.category} />

                                    <span className="booking-status">
                                        {booking.status}
                                    </span>

                                </div>


                                {/* Card Content */}

                                <div className="booking-card-content">

                                    <span className="booking-category">
                                        {booking.event?.category}
                                    </span>

                                    <h2>
                                        {booking.event?.title}
                                    </h2>


                                    <div className="booking-info">

                                        <div>

                                            <small>
                                                DATE
                                            </small>

                                            <strong>
                                                {new Date(
                                                    booking.event?.date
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


                                        <div>

                                            <small>
                                                LOCATION
                                            </small>

                                            <strong>
                                                {booking.event?.location}
                                            </strong>

                                        </div>

                                    </div>

                                    {booking.seats?.length > 0 && <div className="booking-seat-list"><small>YOUR SEATS</small><strong>{booking.seats.join(" · ")}</strong></div>}

                                    {booking.status === "confirmed" && ["Online", "Hybrid"].includes(booking.event?.eventType) && (() => {
                                        const startsAt = new Date(booking.event.date).getTime();
                                        const canJoin = now >= startsAt && now <= startsAt + 12 * 60 * 60 * 1000;
                                        const hasEnded = now > startsAt + 12 * 60 * 60 * 1000;
                                        const hasRecording = Boolean(booking.event?.onlineDetails?.recordingUrl);
                                        return <section className="online-booking-access"><div><span>ONLINE EVENT ACCESS</span><strong>{canJoin ? "Your virtual room is open" : hasEnded ? hasRecording ? "The recording is ready" : "Your session has ended" : "Your virtual ticket is confirmed"}</strong><small>{canJoin ? "Your ticket has been verified for this session." : hasEnded ? "Check your attendance certificate or replay." : `Join opens ${new Date(startsAt).toLocaleString()}`}</small></div><button type="button" onClick={() => onJoinOnline?.(booking.event._id)}>{canJoin ? "Join Event" : hasEnded && hasRecording ? "Watch recording" : "Open event room"} <ArrowUpRight size={14} /></button></section>;
                                    })()}

                                    {booking.status === "confirmed" && booking.passes?.length > 0 && <section className="booking-pass-list" aria-label="Your digital tickets">
                                        <div className="booking-pass-heading"><span>YOUR DIGITAL TICKETS</span><small>Show each QR at the entrance</small></div>
                                        {booking.passes.map((pass, index) => <article className={`booking-pass ${pass.usedAt ? "used" : ""}`} key={pass.ticketCode}>
                                            <button type="button" className="booking-pass-qr" onClick={() => setExpandedTicket({ booking, pass, index })} aria-label={`Enlarge QR code for ${booking.event?.title}, ticket ${index + 1}`} title="View larger QR code"><QRCodeSVG value={pass.ticketCode} size={112} level="M" includeMargin /><span><Maximize2 size={12} /> Enlarge</span></button>
                                            <div className="booking-pass-info"><span className="booking-pass-index">TICKET {String(index + 1).padStart(2, "0")}</span><strong>{booking.ticketType || "Standard"}</strong><small>{pass.seat || `Entry ${index + 1}`}</small><code>{pass.usedAt ? "CHECKED IN" : "VALID FOR ENTRY"}</code><button type="button" className="booking-pass-enlarge" onClick={() => setExpandedTicket({ booking, pass, index })}>View larger QR <Maximize2 size={12} /></button></div>
                                        </article>)}
                                    </section>}

                                    <div className="booking-card-footer">

                                        <div>

                                            <small>
                                                {booking.ticketType || "Standard"} TICKETS
                                            </small>

                                            <strong>
                                                {booking.quantity}
                                            </strong>

                                        </div>

                                        <div>
                                            <small>PRICE PAID</small>
                                            <strong>{Number(booking.unitPrice || 0) === 0 ? "Free" : `LKR ${(Number(booking.unitPrice) * Number(booking.quantity)).toLocaleString("en-LK")}`}</strong>
                                        </div>


                                        <div className="booking-actions">

                                            <button
                                                className="booking-view-button"
                                                onClick={() =>
                                                    onViewEvent(
                                                        booking.event?._id
                                                    )
                                                }
                                            >
                                                View Event →
                                            </button>


                                            {booking.status === "confirmed" && (

                                                <button
                                                    className="booking-cancel-button"
                                                    onClick={() =>
                                                        handleCancelBooking(
                                                            booking._id
                                                        )
                                                    }
                                                    disabled={
                                                        cancellingId ===
                                                        booking._id
                                                    }
                                                >
                                                    {cancellingId ===
                                                    booking._id
                                                        ? "Cancelling..."
                                                        : "Cancel Booking"}
                                                </button>

                                            )}

                                        </div>

                                    </div>

                                </div>

                            </article>

                        ))}

                    </div>

                )}

            </main>

            {expandedTicket && <div className="ticket-qr-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setExpandedTicket(null); }}>
                <section className="ticket-qr-modal" role="dialog" aria-modal="true" aria-labelledby="ticket-qr-title">
                    <button type="button" className="ticket-qr-modal-close" onClick={() => setExpandedTicket(null)} aria-label="Close enlarged ticket"><X size={19} /></button>
                    <span className="ticket-qr-modal-kicker">EVENTHUB DIGITAL TICKET</span>
                    <h2 id="ticket-qr-title">{expandedTicket.booking.event?.title || "Your event ticket"}</h2>
                    <p>{expandedTicket.booking.ticketType || "Standard"} · {expandedTicket.pass.seat || `Ticket ${expandedTicket.index + 1}`}</p>
                    <div className="ticket-qr-large"><QRCodeSVG value={expandedTicket.pass.ticketCode} size={320} level="H" includeMargin /></div>
                    <strong className={`ticket-qr-entry-status ${expandedTicket.pass.usedAt ? "used" : ""}`}>{expandedTicket.pass.usedAt ? "Already checked in" : "Ready to scan at the entrance"}</strong>
                    <small>Keep this code visible for the event organizer to scan.</small>
                </section>
            </div>}

        </div>
    );
}

export default MyBookings;
