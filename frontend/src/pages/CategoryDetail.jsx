import { apiFetch } from "../api";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, CalendarDays, MapPin, Sparkles } from "lucide-react";
import { categories } from "./Categories";
import EventImage from "../components/EventImage";
import "../App.css";

function CategoryDetail({ categoryName, onBack, onViewEvent }) {
    const category = categories.find((item) => item.name === categoryName);
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState("");

    useEffect(() => {
        let active = true;
        const fetchEvents = async () => {
            try {
                const response = await apiFetch("/api/events");
                const data = await response.json();
                if (!response.ok) throw new Error(data.message || "Unable to load events");
                if (active) setEvents(Array.isArray(data) ? data : []);
            } catch (error) {
                if (active) setMessage(error.message || "Unable to connect to the server");
            } finally {
                if (active) setLoading(false);
            }
        };
        fetchEvents();
        return () => { active = false; };
    }, []);

    const categoryEvents = useMemo(() => (
        events.filter((event) => event.category?.toLowerCase() === categoryName?.toLowerCase())
    ), [events, categoryName]);

    if (!category) {
        return (
            <main className="category-detail-page">
                <button className="category-back-button" onClick={onBack}><ArrowLeft size={16} /> All categories</button>
                <div className="category-detail-empty">That category could not be found. Choose another category to keep exploring.</div>
            </main>
        );
    }

    const Icon = category.icon;

    return (
        <main className="category-detail-page">
            <button className="category-back-button" onClick={onBack}><ArrowLeft size={16} /> All categories</button>
            <section className="category-detail-hero">
                <EventImage src={category.image} alt={`${category.name} events`} category={category.name} className="category-detail-image" />
                <span className="category-detail-shade" />
                <div className="category-detail-content">
                    <span className="category-detail-icon"><Icon size={20} /></span>
                    <span className="categories-eyebrow"><Sparkles size={14} /> EVENTHUB COLLECTION</span>
                    <h1>{category.name}<span> events</span></h1>
                    <p>{category.description}. Find your people, make a plan, and be part of the moment.</p>
                    <span className="category-detail-total">{categoryEvents.length} {categoryEvents.length === 1 ? "event" : "events"} in this collection</span>
                </div>
            </section>

            <section className="category-detail-list" aria-labelledby="category-detail-title">
                <div className="category-detail-list-heading">
                    <div><span className="categories-kicker">MADE FOR YOUR INTERESTS</span><h2 id="category-detail-title">Discover {category.name.toLowerCase()}</h2></div>
                    <span>Curated experiences, all in one place</span>
                </div>

                {loading ? (
                    <div className="category-detail-empty">Loading {category.name.toLowerCase()} events…</div>
                ) : message ? (
                    <div className="category-detail-empty">{message}</div>
                ) : categoryEvents.length === 0 ? (
                    <div className="category-detail-empty">
                        <span className="category-empty-icon"><Icon size={23} /></span>
                        <h3>More moments are on the way</h3>
                        <p>There aren’t any {category.name.toLowerCase()} events listed yet. Check back soon, or explore another category.</p>
                        <button onClick={onBack}>Browse all categories <ArrowRight size={15} /></button>
                    </div>
                ) : (
                    <div className="category-detail-event-grid">
                        {categoryEvents.map((event) => (
                            <article className="category-detail-event" key={event._id}>
                                <EventImage src={event.image} alt={event.title} category={event.category} />
                                <div className="category-detail-event-copy">
                                    <span>{event.category}</span>
                                    <h3>{event.title}</h3>
                                    {event.description && <p className="category-detail-event-description">{event.description}</p>}
                                    <div className="category-detail-event-meta">
                                        <span><CalendarDays size={14} />{event.date ? new Date(event.date).toLocaleDateString() : "Date to be announced"}</span>
                                        <span><MapPin size={14} />{event.location || "Location to be announced"}</span>
                                    </div>
                                    <button onClick={() => onViewEvent(event._id)}>Explore event <ArrowRight size={15} /></button>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </section>
        </main>
    );
}

export default CategoryDetail;
