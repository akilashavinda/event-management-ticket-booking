import { useEffect, useState } from "react";
import "../App.css";

function Events() {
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

    return (
        <div className="events-page">

            <header className="events-header">
                <div className="event-logo">
                    <div className="event-logo-icon">E</div>
                    <span>EventHub</span>
                </div>
            </header>

            <main className="events-container">

                <div className="events-heading">
                    <span className="heading-label">DISCOVER</span>

                    <h1>Upcoming Events</h1>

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
                        <div className="event-card" key={event._id}>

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

                            <div className="event-card-content">

                                <span className="event-category">
                                    {event.category}
                                </span>

                                <h2>{event.title}</h2>

                                <p className="event-description">
                                    {event.description}
                                </p>

                                <div className="event-info">
                                    <div>
                                        📅{" "}
                                        {new Date(event.date).toLocaleDateString()}
                                    </div>

                                    <div>
                                        📍 {event.location}
                                    </div>
                                </div>

                                <button className="view-event-button">
                                    View Event →
                                </button>

                            </div>

                        </div>
                    ))}

                </div>

            </main>

        </div>
    );
}

export default Events;