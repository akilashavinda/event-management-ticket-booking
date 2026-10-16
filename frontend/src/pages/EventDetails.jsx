import { useEffect, useState } from "react";
import "../App.css";

function EventDetails({ eventId }) {
    const [event, setEvent] = useState(null);
    const [message, setMessage] = useState("Loading event...");
    const [quantity, setQuantity] = useState(1);
    const [bookingMessage, setBookingMessage] = useState("");

    useEffect(() => {
        const fetchEvent = async () => {
            try {
                const response = await fetch(
                    `http://localhost:5000/api/events/${eventId}`
                );

                const data = await response.json();

                if (response.ok) {
                    setEvent(data);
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

    const handleBookTickets = async () => {
        const loggedInUser = JSON.parse(
            localStorage.getItem("user")
        );

        if (!loggedInUser) {
            setBookingMessage(
                "Please login before booking tickets."
            );
            return;
        }

        try {
            const response = await fetch(
                "http://localhost:5000/api/bookings",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        user: loggedInUser.id,
                        event: event._id,
                        quantity
                    })
                }
            );

            const data = await response.json();

            if (response.ok) {
                setBookingMessage(
                    `Successfully booked ${quantity} ticket${
                        quantity > 1 ? "s" : ""
                    }!`
                );
            } else {
                setBookingMessage(
                    data.message || "Failed to book tickets"
                );
            }
        } catch (error) {
            console.error("Booking error:", error);

            setBookingMessage(
                "Unable to connect to the server"
            );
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

                {event.image ? (

                    <img
                        src={event.image}
                        alt={event.title}
                    />

                ) : (

                    <div className="event-details-hero-placeholder">
                        <span>✦</span>
                    </div>

                )}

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


                    <div className="ticket-quantity-section">

                        <span className="ticket-quantity-label">
                            TICKETS
                        </span>

                        <div className="ticket-quantity-control">

                            <button
                                type="button"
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
                                onClick={() =>
                                    setQuantity(
                                        (current) =>
                                            current + 1
                                    )
                                }
                            >
                                +
                            </button>

                        </div>

                    </div>


                    <button
                        className="event-details-button"
                        onClick={handleBookTickets}
                    >
                        Book Tickets

                        <span>
                            →
                        </span>

                    </button>


                    {bookingMessage && (

                        <div className="booking-message">
                            {bookingMessage}
                        </div>

                    )}


                    <div className="ticket-secure">

                        <span>
                            ✓
                        </span>

                        Secure ticket booking

                    </div>

                </aside>

            </main>

        </div>
    );
}

export default EventDetails;

