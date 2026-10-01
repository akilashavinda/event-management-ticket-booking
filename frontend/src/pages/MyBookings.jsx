import { useEffect, useState } from "react";
import "../App.css";

function MyBookings({ onViewEvent }) {
    const [bookings, setBookings] = useState([]);
    const [message, setMessage] = useState("Loading your bookings...");
    const [cancellingId, setCancellingId] = useState(null);

    // Get the logged-in user
    const loggedInUser = JSON.parse(
        localStorage.getItem("user")
    );

    const userId = loggedInUser?.id;

    useEffect(() => {
        if (!userId) {
            setMessage("Please login to view your bookings.");
            return;
        }

        const fetchBookings = async () => {
            try {
                const response = await fetch(
                    `http://localhost:5000/api/bookings/user/${userId}`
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
            const response = await fetch(
                `http://localhost:5000/api/bookings/${bookingId}`,
                {
                    method: "DELETE"
                }
            );

            const data = await response.json();

            if (response.ok) {
                setBookings((currentBookings) =>
                    currentBookings.map((booking) =>
                        booking._id === bookingId
                            ? {
                                ...booking,
                                status: "cancelled"
                            }
                            : booking
                    )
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

            {/* Header */}

            <header className="my-bookings-header">

                <div className="event-logo">

                    <div className="event-logo-icon">
                        E
                    </div>

                    <span>
                        EventHub
                    </span>

                </div>

                <span className="my-bookings-label">
                    MY BOOKINGS
                </span>

            </header>


            {/* Hero */}

            <section className="my-bookings-hero">

                <span className="my-bookings-eyebrow">
                    YOUR EXPERIENCES
                </span>

                <h1>
                    My Bookings
                </h1>

                <p>
                    Keep track of the events you've reserved and get ready
                    for your next experience.
                </p>

            </section>


            {/* Content */}

            <main className="my-bookings-container">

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

                                    {booking.event?.image ? (

                                        <img
                                            src={booking.event.image}
                                            alt={booking.event.title}
                                        />

                                    ) : (

                                        <div className="booking-card-placeholder">
                                            ✦
                                        </div>

                                    )}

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


                                    <div className="booking-card-footer">

                                        <div>

                                            <small>
                                                TICKETS
                                            </small>

                                            <strong>
                                                {booking.quantity}
                                            </strong>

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

        </div>
    );
}

export default MyBookings;