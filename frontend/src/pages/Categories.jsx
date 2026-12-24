import { apiFetch } from "../api";
import { useEffect, useState } from "react";
import {
    ArrowRight,
    BriefcaseBusiness,
    Dumbbell,
    GraduationCap,
    Music2,
    Palette,
    PartyPopper,
    Sparkles,
    TicketCheck,
    Cpu,
} from "lucide-react";
import EventImage from "../components/EventImage";
import "../App.css";

export const categories = [
    { name: "Music", description: "Live shows, concerts & festivals", icon: Music2, image: "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=900&q=80" },
    { name: "Technology", description: "Ideas, innovation & the future", icon: Cpu, image: "https://images.unsplash.com/photo-1531297484001-80022131f5a1?w=900&q=80" },
    { name: "Sports", description: "Big games & active experiences", icon: Dumbbell, image: "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=900&q=80" },
    { name: "Business", description: "Meet, learn & build connections", icon: BriefcaseBusiness, image: "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=900&q=80" },
    { name: "Education", description: "Workshops, talks & new skills", icon: GraduationCap, image: "https://images.unsplash.com/photo-1523580494863-6f3031224c94?w=900&q=80" },
    { name: "Entertainment", description: "Comedy, culture & nights out", icon: PartyPopper, image: "https://images.unsplash.com/photo-1506157786151-b8491531f063?w=900&q=80" },
    { name: "Other", description: "Find something wonderfully different", icon: Palette, image: "https://images.unsplash.com/photo-1460661419201-fd4cecdf8a8b?w=900&q=80" },
];

function Categories({ onSelectCategory }) {
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState("");

    useEffect(() => {
        const fetchEvents = async () => {
            try {
                const response = await apiFetch("/api/events");
                const data = await response.json();
                if (!response.ok) throw new Error(data.message || "Unable to load events");
                setEvents(Array.isArray(data) ? data : []);
            } catch (error) {
                setMessage(error.message || "Unable to connect to the server");
            } finally {
                setLoading(false);
            }
        };
        fetchEvents();
    }, []);

    return (
        <main className="categories-page">
            <section className="categories-hero">
                <div className="categories-hero-glow" />
                <span className="categories-eyebrow"><Sparkles size={14} /> FIND YOUR NEXT EXPERIENCE</span>
                <h1>Explore by <span>category.</span></h1>
                <p>From front-row moments to fresh ideas, find the events that feel like you.</p>
                <div className="categories-hero-note"><TicketCheck size={16} /> {events.length} {events.length === 1 ? "event" : "events"} to discover</div>
            </section>

            <section className="categories-content" aria-labelledby="categories-title">
                <div className="categories-heading-row">
                    <div>
                        <span className="categories-kicker">PICK YOUR MOOD</span>
                        <h2 id="categories-title">What are you in the mood for?</h2>
                    </div>
                </div>

                <div className="category-page-grid">
                    {categories.map(({ name, description, icon: Icon, image }) => {
                        const count = events.filter((event) => event.category?.toLowerCase() === name.toLowerCase()).length;
                        return (
                            <button
                                className="category-page-card"
                                key={name}
                                onClick={() => onSelectCategory(name)}
                                aria-label={`Explore ${name} events`}
                            >
                                <EventImage src={image} alt={`${name} event category`} category={name} className="category-page-image" />
                                <span className="category-page-shade" />
                                <span className="category-page-card-top"><span className="category-page-icon"><Icon size={19} /></span><span className="category-page-count">{count} {count === 1 ? "event" : "events"}</span></span>
                                <span className="category-page-copy"><strong>{name}</strong><small>{description}</small></span>
                                <span className="category-page-arrow"><ArrowRight size={17} /></span>
                            </button>
                        );
                    })}
                </div>

                {loading && <p className="categories-load-note">Finding the latest events for you…</p>}
                {!loading && message && <p className="categories-load-note">{message}</p>}
            </section>
        </main>
    );
}

export default Categories;
