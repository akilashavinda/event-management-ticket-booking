import { useEffect, useState } from "react";
import "../App.css";

function Events({ onViewEvent }) {
    const [events, setEvents] = useState([]);
    const [message, setMessage] = useState("Loading events...");

    useEffect(() => {
        const fetchEvents = async () => {
            try {
                const response = await fetch(
                    "http://localhost:5000/api/events"
                );

                const data = await response.json();

                if (response.ok) {
                    setEvents(data);
                    setMessage("");
                } else {
                    setMessage("Failed to load events");
                }
            } catch (error) {
                console.error("Fetch events error:", error);
                setMessage("Unable to connect to the server");
            }
        };

        fetchEvents();
    }, []);

    const handleDeleteEvent = async (eventId) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this event?"
        );

        if (!confirmed) {
            return;
        }

        try {
            const response = await fetch(
                `http://localhost:5000/api/events/${eventId}`,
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

    return (
        <div className="events-page">

            {/* Events */}

            <main className="events-container">

                <div className="events-heading">

                    <span className="heading-label">
                        DISCOVER
                    </span>

                    <h1>
                        Upcoming Events
                    </h1>

                    <p>
                        Discover exciting events and find your next
                        unforgettable experience.
                    </p>

                </div>


                {message && (
                    <div className="events-message">
                        {message}
                    </div>
                )}


                <div className="events-grid">

                    {events.map((event) => (

                        <div
                            className="event-card"
                            key={event._id}
                        >

                            {/* Event Image */}

                            <div className="event-card-image">

                                {event.image ? (

                                    <img
                                        src={event.image}
                                        alt={event.title}
                                    />

                                ) : (

                                    <div className="event-card-placeholder">
                                        <span>✦</span>
                                    </div>

                                )}

                            </div>


                            {/* Event Content */}

                            <div className="event-card-content">

                                <span className="event-category">
                                    {event.category}
                                </span>

                                <h2>
                                    {event.title}
                                </h2>

                                <p className="event-description">
                                    {event.description}
                                </p>


                                <div className="event-info">

                                    <div>
                                        📅{" "}
                                        {new Date(
                                            event.date
                                        ).toLocaleDateString()}
                                    </div>

                                    <div>
                                        📍 {event.location}
                                    </div>

                                </div>


                                {/* Actions */}

                                <div className="event-card-actions">

                                    <button
                                        className="view-event-button"
                                        onClick={() =>
                                            onViewEvent(
                                                event._id
                                            )
                                        }
                                    >
                                        View Event →
                                    </button>

                                    <button
                                        className="delete-event-button"
                                        onClick={() =>
                                            handleDeleteEvent(
                                                event._id
                                            )
                                        }
                                    >
                                        Delete
                                    </button>

                                </div>

                            </div>

                        </div>

                    ))}

                </div>

            </main>

        </div>
    );
}

export default Events;
