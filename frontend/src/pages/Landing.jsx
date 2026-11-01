import { ArrowUpRight, CalendarDays, Compass, TicketCheck } from "lucide-react";
import HomeHero from "../components/HomeHero";
import "../App.css";

const highlights = [
    {
        icon: Compass,
        label: "Find your kind of fun",
        description: "Explore concerts, festivals, workshops, sports and more.",
    },
    {
        icon: TicketCheck,
        label: "Book in a few clicks",
        description: "Reserve your spot and keep your plans together.",
    },
    {
        icon: CalendarDays,
        label: "Make it happen",
        description: "Create an event and bring your community together.",
    },
];

function Landing({ onLogin, onViewEvents, onContact }) {
    return (
        <main className="landing-page">
            <div id="top">
                <HomeHero onLogin={onLogin} onViewEvents={onViewEvents} />
            </div>

            <section className="landing-highlights" aria-labelledby="landing-highlights-title">
                <div className="landing-highlights-heading">
                    <span className="landing-kicker">YOUR PLANS, UPGRADED</span>
                    <h2 id="landing-highlights-title">Good things happen when you show up.</h2>
                    <p>From discovering something new to getting everyone in the room, EventHub makes it easy.</p>
                </div>
                <div className="landing-highlight-grid">
                    {highlights.map(({ icon: Icon, label, description }, index) => (
                        <article className="landing-highlight-card" key={label}>
                            <span className="landing-highlight-index">0{index + 1}</span>
                            <span className="landing-highlight-icon"><Icon size={20} /></span>
                            <h3>{label}</h3>
                            <p>{description}</p>
                        </article>
                    ))}
                </div>
            </section>

            <footer className="landing-footer">
                <span className="landing-footer-brand">EventHub</span>
                <span>Discover it. Book it. Live it.</span>
                <div className="landing-footer-actions">
                    <button onClick={onContact}>Contact us <ArrowUpRight size={14} /></button>
                    <button onClick={onLogin}>Get started <ArrowUpRight size={14} /></button>
                </div>
            </footer>
        </main>
    );
}

export default Landing;
