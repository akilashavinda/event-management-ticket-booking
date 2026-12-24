import { useState } from "react";
import {
    ArrowRight,
    ArrowUpRight,
    CalendarDays,
    Compass,
    Mail,
    MessageCircle,
    Send,
    TicketCheck,
} from "lucide-react";
import "../App.css";

function Contact({ onLogin, onViewEvents, onViewBookings, onCreateEvent }) {
    const [form, setForm] = useState({ name: "", email: "", topic: "", message: "" });
    const [notice, setNotice] = useState("");
    const supportEmail = import.meta.env.VITE_SUPPORT_EMAIL || "hello@eventhub.com";

    const updateField = (event) => {
        setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
        setNotice("");
    };

    const handleSubmit = (event) => {
        event.preventDefault();
        if (!supportEmail) {
            setNotice("Message delivery is not configured yet. Set VITE_SUPPORT_EMAIL in the frontend environment to enable sending.");
            return;
        }

        const subject = encodeURIComponent(form.topic || "EventHub support request");
        const body = encodeURIComponent(
            `From: ${form.name}\nEmail: ${form.email}\n\n${form.message}`
        );
        window.location.href = `mailto:${supportEmail}?subject=${subject}&body=${body}`;
        setNotice("Your email app is opening with your message ready to send.");
    };

    return (
        <main className="contact-page">
            <div id="contact-top" className="contact-hero">
                <div className="contact-hero-glow" />
                <div className="contact-hero-copy">
                    <span className="contact-kicker"><MessageCircle size={14} /> WE’RE HERE TO HELP</span>
                    <h1>Let’s make<br /><span>it happen.</span></h1>
                    <p>Questions about an event, a booking, or bringing your own idea to life? Send us a note and we’ll help you find the right next step.</p>
                    <div className="contact-promise"><span className="contact-promise-dot" /> Real people. Helpful answers.</div>
                </div>
                <div className="contact-hero-art" aria-hidden="true">
                    <div className="contact-art-ring contact-art-ring-one" />
                    <div className="contact-art-ring contact-art-ring-two" />
                    <div className="contact-art-orbit"><span /><span /><span /></div>
                    <div className="contact-art-card"><span><Mail size={22} /></span><div><strong>We’re listening</strong><small>Your next great experience matters.</small></div></div>
                </div>
            </div>

            <section className="contact-content-grid">
                <div className="contact-info-column">
                    <div className="contact-section-heading">
                        <span className="profile-eyebrow">GET IN TOUCH</span>
                        <h2>What can we help with?</h2>
                        <p>Choose a topic in your message and we’ll get you pointed in the right direction.</p>
                    </div>
                    <div className="contact-help-list">
                        <button onClick={onViewBookings}>
                            <span className="contact-help-icon"><TicketCheck size={19} /></span>
                            <span><strong>Bookings & tickets</strong><small>Questions about a reservation or your plans</small></span>
                            <ArrowRight size={16} />
                        </button>
                        <button onClick={onViewEvents}>
                            <span className="contact-help-icon"><Compass size={19} /></span>
                            <span><strong>Finding an event</strong><small>Need a hand discovering the right experience?</small></span>
                            <ArrowRight size={16} />
                        </button>
                        <button onClick={onCreateEvent}>
                            <span className="contact-help-icon"><CalendarDays size={19} /></span>
                            <span><strong>Hosting an event</strong><small>Let’s help you bring people together</small></span>
                            <ArrowRight size={16} />
                        </button>
                    </div>
                    <div className="contact-note"><span><Mail size={17} /></span><p><strong>Prefer email?</strong><br /><a href={`mailto:${supportEmail}`}>{supportEmail}</a><br />Support available 24/7.</p></div>
                </div>

                <section className="contact-form-card" aria-labelledby="contact-form-title">
                    <div className="contact-form-heading">
                        <div><span className="profile-eyebrow">SEND A MESSAGE</span><h2 id="contact-form-title">We’re all ears.</h2></div>
                        <span className="contact-form-mark"><Send size={18} /></span>
                    </div>
                    <form onSubmit={handleSubmit}>
                        <div className="contact-field-row">
                            <label>Your name<input name="name" value={form.name} onChange={updateField} placeholder="Alex Morgan" autoComplete="name" required /></label>
                            <label>Email address<input name="email" type="email" value={form.email} onChange={updateField} placeholder="alex@example.com" autoComplete="email" required /></label>
                        </div>
                        <label>What’s this about?
                            <select name="topic" value={form.topic} onChange={updateField} required>
                                <option value="" disabled>Choose a topic</option>
                                <option>Booking and tickets</option>
                                <option>Discovering events</option>
                                <option>Hosting an event</option>
                                <option>Something else</option>
                            </select>
                        </label>
                        <label>Your message<textarea name="message" value={form.message} onChange={updateField} placeholder="Tell us a little about how we can help…" rows={5} required /></label>
                        <button className="contact-submit" type="submit">Prepare message <ArrowRight size={17} /></button>
                        {notice && <p className="contact-form-notice" role="status">{notice}</p>}
                    </form>
                </section>
            </section>

            <footer className="contact-footer"><span>EventHub</span><span>Discover it. Book it. Live it.</span><button onClick={onLogin || onViewEvents}>{onLogin ? "Get started" : "Explore events"} <ArrowUpRight size={14} /></button></footer>
        </main>
    );
}

export default Contact;
