import { apiFetch } from "../api";
import { useEffect, useState } from "react";
import "../App.css";
import HomeHero from "../components/HomeHero";
import HomeFooter from "../components/HomeFooter";
function Home({
    onViewEvents,
    onViewBookings,
    onViewCategories,
    onCreateEvent,
    onViewEvent,
    onContact,
}) {
    const [events, setEvents] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchEvents = async () => {
            try {
                const response = await apiFetch(
                    "/api/events"
                );

                const data = await response.json();

                if (response.ok) {
                    setEvents(data);
                }
            } catch (error) {
                console.error("Error fetching events:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchEvents();
    }, []);

    const featuredEvents = events
        .filter((event) =>
            event.title
                ?.toLowerCase()
                .includes(search.toLowerCase())
        )
        .slice(0, 3);

    const handleSearch = () => {
        onViewEvents();
    };

    return (
        <div className="premium-home">

            {/* =====================================================
                NAVBAR
            ===================================================== */}
{/* =====================================================
                HERO
            ===================================================== */}

            <section className="premium-hero">

                <div className="premium-hero-image"></div>

                <div className="premium-hero-gradient"></div>

                <div className="premium-hero-content">

                    <div className="premium-live-badge">
                        <span className="live-dot"></span>
                        DISCOVER WHAT'S HAPPENING
                    </div>


                    <h1>
                        Moments worth
                        <br />
                        <span>showing up for.</span>
                    </h1>


                    <p className="premium-hero-description">
                        Discover concerts, festivals, workshops,
                        sports and experiences happening around you.
                    </p>


                    <div className="premium-hero-buttons">

                        <button
                            className="premium-explore-btn"
                            onClick={() => onViewEvents()}
                        >
                            Explore Events
                            <span>→</span>
                        </button>

                        <button
                            className="premium-create-btn"
                            onClick={() => onCreateEvent()}
                        >
                            + Create an Event
                        </button>

                    </div>

                </div>


                {/* Floating hero information */}

                <div className="premium-hero-stat">

                    <span className="hero-stat-number">
                        {events.length > 0
                            ? `${events.length}+`
                            : "0"}
                    </span>

                    <span className="hero-stat-text">
                        Events available
                    </span>

                </div>


                <div className="premium-scroll-indicator">

                    <span>SCROLL TO DISCOVER</span>

                    <div className="scroll-line"></div>

                </div>

            </section>


            {/* =====================================================
                SEARCH
            ===================================================== */}

            <section className="premium-search-wrapper">

                <div className="premium-search">

                    <div className="premium-search-left">

                        <div className="premium-search-icon">
                            ⌕
                        </div>

                        <div className="premium-search-input">

                            <span>
                                FIND YOUR NEXT EXPERIENCE
                            </span>

                            <input
                                type="text"
                                value={search}
                                onChange={(e) =>
                                    setSearch(e.target.value)
                                }
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                        handleSearch();
                                    }
                                }}
                                placeholder="Search concerts, workshops, sports..."
                            />

                        </div>

                    </div>


                    <button
                        className="premium-search-button"
                        onClick={handleSearch}
                    >
                        Search
                    </button>

                </div>

            </section>


            {/* =====================================================
                CATEGORIES
            ===================================================== */}

            <section className="premium-section">

                <div className="premium-heading-row">

                    <div>

                        <span className="premium-label">
                            EXPLORE BY CATEGORY
                        </span>

                        <h2>
                            Find your kind
                            <br />
                            of experience.
                        </h2>

                    </div>

                    <button
                        className="premium-text-button"
                        onClick={() => onViewCategories()}
                    >
                        View all categories →
                    </button>

                </div>


                <div className="premium-category-grid">

                    <button
                        className="premium-category premium-category-large"
                        onClick={() => onViewCategories()}
                    >
                        <div className="category-image category-music"></div>

                        <div className="category-overlay"></div>

                        <div className="category-content">

                            <span className="category-icon">
                                ♫
                            </span>

                            <h3>
                                Music
                            </h3>

                            <p>
                                Concerts, festivals & live shows
                            </p>

                            <span className="category-arrow">
                                ↗
                            </span>

                        </div>

                    </button>


                    <button
                        className="premium-category"
                        onClick={() => onViewCategories()}
                    >
                        <div className="category-image category-tech"></div>

                        <div className="category-overlay"></div>

                        <div className="category-content">

                            <span className="category-icon">
                                ◇
                            </span>

                            <h3>
                                Technology
                            </h3>

                            <p>
                                Innovation & ideas
                            </p>

                            <span className="category-arrow">
                                ↗
                            </span>

                        </div>

                    </button>


                    <button
                        className="premium-category"
                        onClick={() => onViewCategories()}
                    >
                        <div className="category-image category-sports"></div>

                        <div className="category-overlay"></div>

                        <div className="category-content">

                            <span className="category-icon">
                                ◉
                            </span>

                            <h3>
                                Sports
                            </h3>

                            <p>
                                Games & competitions
                            </p>

                            <span className="category-arrow">
                                ↗
                            </span>

                        </div>

                    </button>


                    <button
                        className="premium-category"
                        onClick={() => onViewCategories()}
                    >
                        <div className="category-image category-arts"></div>

                        <div className="category-overlay"></div>

                        <div className="category-content">

                            <span className="category-icon">
                                ✧
                            </span>

                            <h3>
                                Arts
                            </h3>

                            <p>
                                Creative experiences
                            </p>

                            <span className="category-arrow">
                                ↗
                            </span>

                        </div>

                    </button>

                </div>

            </section>


            {/* =====================================================
                FEATURED EVENTS
            ===================================================== */}

            <section className="premium-section premium-events-section">

                <div className="premium-heading-row">

                    <div>

                        <span className="premium-label">
                            DON'T MISS OUT
                        </span>

                        <h2>
                            Events worth
                            <br />
                            your time.
                        </h2>

                    </div>

                    <button
                        className="premium-text-button"
                        onClick={() => onViewEvents()}
                    >
                        Explore all events →
                    </button>

                </div>


                {loading ? (

                    <div className="premium-loading">
                        <div className="premium-spinner"></div>
                        <span>Finding amazing events...</span>
                    </div>

                ) : featuredEvents.length === 0 ? (

                    <div className="premium-empty">

                        <div className="empty-icon">
                            ✦
                        </div>

                        <h3>
                            Your next experience starts here.
                        </h3>

                        <p>
                            No events are available yet.
                            Be the first to create one.
                        </p>

                        <button
                            onClick={() => onCreateEvent()}
                        >
                            Create an Event →
                        </button>

                    </div>

                ) : (

                    <div className="premium-events-grid">

                        {featuredEvents.map((event, index) => {

                            const eventDate = event.date
                                ? new Date(event.date)
                                : null;

                            return (

                                <article
                                    className={`premium-event-card ${
                                        index === 0
                                            ? "featured-event-card"
                                            : ""
                                    }`}
                                    key={event._id}
                                >

                                    <div className="premium-event-image">

                                        {event.image ? (

                                            <img
                                                src={event.image}
                                                alt={event.title}
                                            />

                                        ) : (

                                            <div className="premium-event-placeholder">
                                                <span>✦</span>
                                            </div>

                                        )}


                                        <div className="event-image-shade"></div>


                                        {event.category && (

                                            <span className="premium-event-category">
                                                {event.category}
                                            </span>

                                        )}


                                        {eventDate && (

                                            <div className="premium-date-badge">

                                                <span>
                                                    {eventDate.toLocaleDateString(
                                                        "en-US",
                                                        {
                                                            month: "short",
                                                        }
                                                    )}
                                                </span>

                                                <strong>
                                                    {eventDate.getDate()}
                                                </strong>

                                            </div>

                                        )}

                                    </div>


                                    <div className="premium-event-body">

                                        <div className="premium-event-meta">

                                            <span>
                                                {eventDate
                                                    ? eventDate.toLocaleDateString(
                                                          "en-US",
                                                          {
                                                              weekday: "long",
                                                          }
                                                      )
                                                    : "Date TBA"}
                                            </span>

                                            <span>
                                                •
                                            </span>

                                            <span>
                                                {event.location ||
                                                    "Location TBA"}
                                            </span>

                                        </div>


                                        <h3>
                                            {event.title}
                                        </h3>


                                        <p>
                                            {event.description ||
                                                "Join us for an unforgettable experience."}
                                        </p>


                                        <button
                                            className="premium-event-button"
                                            onClick={() =>
                                                onViewEvent(
                                                    event._id
                                                )
                                            }
                                        >
                                            <span>
                                                View event
                                            </span>

                                            <span>
                                                →
                                            </span>
                                        </button>

                                    </div>

                                </article>

                            );
                        })}

                    </div>

                )}

            </section>


            {/* =====================================================
                STATS
            ===================================================== */}

            <section className="premium-stats">

                <div className="premium-stat-item">

                    <strong>
                        01
                    </strong>

                    <span>
                        Discover
                    </span>

                    <p>
                        Find experiences that match
                        your interests.
                    </p>

                </div>


                <div className="premium-stat-item">

                    <strong>
                        02
                    </strong>

                    <span>
                        Book
                    </span>

                    <p>
                        Secure your tickets in just
                        a few clicks.
                    </p>

                </div>


                <div className="premium-stat-item">

                    <strong>
                        03
                    </strong>

                    <span>
                        Experience
                    </span>

                    <p>
                        Show up and make memories
                        worth keeping.
                    </p>

                </div>


                <div className="premium-stat-highlight">

                    <span>
                        EVENTHUB
                    </span>

                    <strong>
                        Made for moments.
                    </strong>

                </div>

            </section>


            {/* =====================================================
                CREATE EVENT SECTION
            ===================================================== */}

            <section className="premium-create-section">

                <div className="create-section-image"></div>

                <div className="create-section-overlay"></div>


                <div className="create-section-content">

                    <span className="premium-label light">
                        HAVE SOMETHING TO SHARE?
                    </span>

                    <h2>
                        Your event.
                        <br />
                        <span>Your audience.</span>
                    </h2>

                    <p>
                        Create an event, invite your audience,
                        and turn an idea into an experience.
                    </p>

                    <button
                        onClick={() => onCreateEvent()}
                    >
                        Start creating →
                    </button>

                </div>

            </section>


            {/* =====================================================
                FINAL CTA
            ===================================================== */}

            <section className="premium-final-cta">

                <div className="final-cta-glow"></div>

                <span className="premium-label">
                    YOUR NEXT EXPERIENCE IS WAITING
                </span>

                <h2>
                    Don't just hear
                    <br />
                    about it.
                    <span> Be there.</span>
                </h2>

                <button
                    onClick={() => onViewEvents()}
                >
                    Discover Events
                    <span>→</span>
                </button>

            </section>


            {/* =====================================================
                FOOTER
            ===================================================== */}

           <HomeFooter
    onViewEvents={onViewEvents}
    onViewBookings={onViewBookings}
    onCreateEvent={onCreateEvent}
    onContact={onContact}
/>

        </div>
    );
}

export default Home;


