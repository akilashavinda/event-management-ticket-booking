import { useState } from "react";
import "../App.css";

function CreateEvent() {
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [date, setDate] = useState("");
    const [location, setLocation] = useState("");
    const [category, setCategory] = useState("");
    const [image, setImage] = useState("");
    const [message, setMessage] = useState("");

    const handleCreateEvent = async (e) => {
        e.preventDefault();

        try {
            const response = await fetch(
                "http://localhost:5000/api/events",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        title,
                        description,
                        date,
                        location,
                        category,
                        image,
                        organizer: "6abaaa2036d8cbd2630efb75"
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
                setImage("");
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

            <header className="event-header">
                <div className="event-logo">
                    <div className="event-logo-icon">E</div>
                    <span>EventHub</span>
                </div>

                <div className="event-header-text">
                    Organizer Panel
                </div>
            </header>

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

                            {image ? (
                                <img
                                    src={image}
                                    alt="Event preview"
                                />
                            ) : (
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