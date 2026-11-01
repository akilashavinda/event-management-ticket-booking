import { apiFetch } from "../api";
import EventImage from "../components/EventImage";
import { useState } from "react";
import "../App.css";

const imageSuggestions = {
    Music: [
        "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=900&q=80",
        "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=900&q=80",
    ],
    Technology: [
        "https://images.unsplash.com/photo-1531297484001-80022131f5a1?auto=format&fit=crop&w=900&q=80",
        "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=900&q=80",
    ],
    Sports: [
        "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=900&q=80",
        "https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=900&q=80",
    ],
    Business: [
        "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=900&q=80",
        "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=900&q=80",
    ],
    Education: [
        "https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&w=900&q=80",
        "https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=900&q=80",
    ],
    Entertainment: [
        "https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=900&q=80",
        "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=900&q=80",
    ],
    Other: [
        "https://images.unsplash.com/photo-1460661419201-fd4cecdf8a8b?auto=format&fit=crop&w=900&q=80",
        "https://images.unsplash.com/photo-1561214115-f2f134cc4912?auto=format&fit=crop&w=900&q=80",
    ],
};

const initialTicketTypes = () => [
    { name: "Standard", price: "2500", capacity: "70" },
    { name: "VIP", price: "5000", capacity: "20" },
    { name: "Early Bird", price: "1800", capacity: "10" },
];

function CreateEvent() {
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [date, setDate] = useState("");
    const [location, setLocation] = useState("");
    const [category, setCategory] = useState("");
    const [eventType, setEventType] = useState("In person");
    const [onlineDetails, setOnlineDetails] = useState({ joinUrl: "", streamUrl: "", recordingUrl: "", recordingAccess: "ticket", minimumAttendanceMinutes: "5" });
    const [image, setImage] = useState("");
    const [ticketTypes, setTicketTypes] = useState(initialTicketTypes);
    const [message, setMessage] = useState("");
    const capacity = ticketTypes.reduce((sum, ticket) => sum + Number(ticket.capacity || 0), 0);
    const updateTicketType = (name, field, value) => setTicketTypes((current) => current.map((ticket) => ticket.name === name ? { ...ticket, [field]: value } : ticket));

    const handleCreateEvent = async (e) => {
        e.preventDefault();

        let user = null;
        try {
            user = JSON.parse(localStorage.getItem("user") || "null");
        } catch {
            user = null;
        }
        const organizerId = user?.id || user?._id;
        if (!organizerId) {
            setMessage("Please log in before creating an event.");
            return;
        }

        try {
            const response = await apiFetch(
                "/api/events",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        title,
                        description,
                        date: new Date(date).toISOString(),
                        location,
                        category,
                        eventType,
                        onlineDetails: { ...onlineDetails, minimumAttendanceMinutes: Number(onlineDetails.minimumAttendanceMinutes) || 5 },
                        ticketTypes: ticketTypes.map((ticket) => ({ ...ticket, price: Number(ticket.price), capacity: Number(ticket.capacity) })),
                        image,
                        capacity,
                        organizer: organizerId
                    })
                }
            );

            const data = await response.json();

            if (response.ok) {
                setMessage("Event created successfully!");

                setTitle("");
                setDescription("");
                setDate("");
                setLocation("");
                setCategory("");
                setEventType("In person");
                setOnlineDetails({ joinUrl: "", streamUrl: "", recordingUrl: "", recordingAccess: "ticket", minimumAttendanceMinutes: "5" });
                setImage("");
                setTicketTypes(initialTicketTypes());
            } else {
                setMessage(data.message || "Failed to create event");
            }

        } catch (error) {
            console.error("Create event error:", error);
            setMessage("Unable to connect to the server");
        }
    };

    return (
        <div className="create-event-page">

            <main className="create-event-container">

                <div className="create-event-heading">
                    <span className="heading-label">ORGANIZER</span>

                    <h1>Create Your Event</h1>

                    <p>
                        Bring your idea to life and share an unforgettable
                        experience with your audience.
                    </p>
                </div>

                <div className="create-event-card">

                    <div className="event-form-top">

                        <div className="event-image-preview">

                            {image ? <EventImage src={image} alt="Event preview" category={category} /> : (
                                <div className="image-placeholder">
                                    <div className="image-icon">✦</div>

                                    <h3>Event Image</h3>

                                    <p>
                                        Add an image URL to preview
                                        your event.
                                    </p>
                                </div>
                            )}

                        </div>

                        <div className="event-form-content">

                            <form onSubmit={handleCreateEvent}>

                                <div className="form-section">

                                    <h2>Event Information</h2>

                                    <p className="section-description">
                                        Tell people what your event is about.
                                    </p>

                                    <div className="input-group-modern">
                                        <label>Event Title</label>

                                        <input
                                            type="text"
                                            value={title}
                                            onChange={(e) =>
                                                setTitle(e.target.value)
                                            }
                                            placeholder="e.g. AI & Robotics Workshop"
                                            required
                                        />
                                    </div>

                                    <div className="input-group-modern">
                                        <label>Description</label>

                                        <textarea
                                            value={description}
                                            onChange={(e) =>
                                                setDescription(e.target.value)
                                            }
                                            placeholder="Describe your event..."
                                            rows="5"
                                            required
                                        />
                                    </div>

                                </div>

                                <div className="form-section">

                                    <h2>Event Details</h2>

                                    <div className="form-grid">

                                        <div className="input-group-modern">
                                            <label>Date & Time</label>

                                            <input
                                                type="datetime-local"
                                                value={date}
                                                onChange={(e) =>
                                                    setDate(e.target.value)
                                                }
                                                required
                                            />
                                        </div>

                                        <div className="input-group-modern">
                                            <label>Location</label>

                                            <input
                                                type="text"
                                                value={location}
                                                onChange={(e) =>
                                                    setLocation(e.target.value)
                                                }
                                                placeholder="e.g. Colombo"
                                                required
                                            />
                                        </div>

                                    </div>

                                    <div className="create-ticket-capacity"><span>MAX ATTENDEES</span><strong>{capacity.toLocaleString()}</strong><small>Total available across all ticket types</small></div>

                                    <div className="form-grid">

                                        <div className="input-group-modern">
                                            <label>Category</label>

                                            <select
                                                value={category}
                                                onChange={(e) =>
                                                    setCategory(e.target.value)
                                                }
                                                required
                                            >
                                                <option value="">
                                                    Select category
                                                </option>
                                                <option value="Technology">
                                                    Technology
                                                </option>
                                                <option value="Music">
                                                    Music
                                                </option>
                                                <option value="Sports">
                                                    Sports
                                                </option>
                                                <option value="Business">
                                                    Business
                                                </option>
                                                <option value="Education">
                                                    Education
                                                </option>
                                                <option value="Entertainment">
                                                    Entertainment
                                                </option>
                                                <option value="Other">
                                                    Other
                                                </option>
                                            </select>

                                        </div>

                                        <div className="input-group-modern">
                                            <label>Event type</label>
                                            <select value={eventType} onChange={(e) => setEventType(e.target.value)} required>
                                                <option>In person</option>
                                                <option>Online</option>
                                                <option>Hybrid</option>
                                            </select>
                                        </div>

                                        {["Online", "Hybrid"].includes(eventType) && <section className="online-event-setup">
                                            <div className="online-event-setup-heading"><span>VIRTUAL EXPERIENCE</span><h3>Set up online access</h3><p>Tickets protect the EventHub room. Add your video or meeting links for booked guests.</p></div>
                                            <label>Meeting room link<input type="url" value={onlineDetails.joinUrl} onChange={(event) => setOnlineDetails((current) => ({ ...current, joinUrl: event.target.value }))} placeholder="https://meet.example.com/your-room" /></label>
                                            <label>Live stream embed URL <small>Optional · e.g. a YouTube Live embed link</small><input type="url" value={onlineDetails.streamUrl} onChange={(event) => setOnlineDetails((current) => ({ ...current, streamUrl: event.target.value }))} placeholder="https://www.youtube.com/embed/..." /></label>
                                            <label>Recording URL <small>Optional · add after the event for replay</small><input type="url" value={onlineDetails.recordingUrl} onChange={(event) => setOnlineDetails((current) => ({ ...current, recordingUrl: event.target.value }))} placeholder="https://..." /></label>
                                            <label>Recording access<select value={onlineDetails.recordingAccess} onChange={(event) => setOnlineDetails((current) => ({ ...current, recordingAccess: event.target.value }))}><option value="ticket">Confirmed ticket required</option><option value="public">Free · no booking required</option></select></label>
                                            <label>Minutes to qualify for certificate<input type="number" min="1" max="360" value={onlineDetails.minimumAttendanceMinutes} onChange={(event) => setOnlineDetails((current) => ({ ...current, minimumAttendanceMinutes: event.target.value }))} required /></label>
                                        </section>}

                                        <div className="input-group-modern">
                                            <label>Image URL</label>

                                            <input
                                                type="text"
                                                value={image}
                                                onChange={(e) =>
                                                    setImage(e.target.value)
                                                }
                                                placeholder="https://example.com/image.jpg"
                                            />
                                        </div>

                                    </div>

                                    <section className="create-ticket-types">
                                        <div className="create-ticket-types-heading"><span>TICKET EXPERIENCE</span><h3>Set up your ticket tiers</h3><p>Choose a price and ticket quantity for each option. Set quantity to 0 to hide a tier.</p></div>
                                        <div className="create-ticket-type-grid">
                                            {ticketTypes.map((ticket) => <article className={`create-ticket-type-card ${ticket.name.toLowerCase().replace(" ", "-")}`} key={ticket.name}>
                                                <div><strong>{ticket.name}</strong><small>{ticket.name === "Standard" ? "General admission" : ticket.name === "VIP" ? "Premium access" : "Limited early offer"}</small></div>
                                                <label>Price (LKR)<input type="number" min="0" max="10000000" step="1" value={ticket.price} onChange={(event) => updateTicketType(ticket.name, "price", event.target.value)} required /></label>
                                                <label>Tickets<input type="number" min="0" max="100000" value={ticket.capacity} onChange={(event) => updateTicketType(ticket.name, "capacity", event.target.value)} required /></label>
                                            </article>)}
                                        </div>
                                    </section>

                                    {category && (
                                        <div className="event-image-suggestions">
                                            <div className="event-image-suggestions-heading">
                                                <span>IMAGE IDEAS FOR {category.toUpperCase()}</span>
                                                <small>Choose a photo or keep your own URL</small>
                                            </div>
                                            <div className="event-image-suggestion-list">
                                                {imageSuggestions[category].map((suggestion, index) => (
                                                    <button
                                                        type="button"
                                                        className={`event-image-suggestion ${image === suggestion ? "selected" : ""}`}
                                                        key={suggestion}
                                                        onClick={() => setImage(suggestion)}
                                                        aria-label={`Use ${category} image suggestion ${index + 1}`}
                                                    >
                                                        <EventImage src={suggestion} alt={`${category} event image idea ${index + 1}`} category={category} />
                                                        <span>{image === suggestion ? "Selected" : `Idea ${index + 1}`}</span>
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                </div>

                                {message && (
                                    <div className="event-message">
                                        {message}
                                    </div>
                                )}

                                <button
                                    type="submit"
                                    className="create-event-button"
                                >
                                    Create Event
                                    <span>→</span>
                                </button>

                            </form>

                        </div>

                    </div>

                </div>

            </main>

        </div>
    );
}

export default CreateEvent;
