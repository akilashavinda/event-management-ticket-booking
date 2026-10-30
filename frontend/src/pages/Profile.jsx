import { apiFetch } from "../api";
import { useEffect, useMemo, useState } from "react";
import {
  Mail, ShieldCheck, Fingerprint, CalendarDays, Copy, Check,
  Ticket, PlusCircle, LayoutDashboard, ChevronRight, Sparkles,
} from "lucide-react";
import "./Profile.css";

/**
 * Drop-in profile page for EventHub.
 * Uses your existing theme tokens (--accent, --surface, --text, ...) so
 * light/dark mode works automatically.
 *
 * Props:
 *  user       { id, name, email, role, createdAt }
 *  stats      { bookings, tickets, eventsCreated }  (optional)
 *  onNavigate (path) => void   e.g. navigate from react-router
 *  onLogout   () => void
 */
export default function Profile({
  user = {},
  stats = {},
  onNavigate = () => {},
}) {
  const [copied, setCopied] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [activity, setActivity] = useState({ bookings: 0, tickets: 0, eventsCreated: 0, eventsSaved: 0 });

  const name = user.name || user.username || "Guest";
  const role = user.role || "customer";
  const id = String(user.id || user._id || "0000000000");
  const initials = name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const isOrganizer = ["organizer", "admin"].includes(String(role).toLowerCase());
  const since = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString(undefined, { month: "short", year: "numeric" })
    : "Today";

  useEffect(() => {
    if (!id || id === "0000000000") return;
    let active = true;

    const loadActivity = async () => {
      const [bookingsResult, eventsResult] = await Promise.allSettled([
        apiFetch(`/api/bookings/user/${encodeURIComponent(id)}`).then(async (response) => {
          if (!response.ok) throw new Error("Unable to load bookings");
          return response.json();
        }),
        isOrganizer
          ? apiFetch(`/api/events/organizer/${encodeURIComponent(id)}`).then(async (response) => {
              if (!response.ok) throw new Error("Unable to load hosted events");
              return response.json();
            })
          : Promise.resolve([]),
      ]);

      if (!active) return;
      const bookings = bookingsResult.status === "fulfilled" && Array.isArray(bookingsResult.value)
        ? bookingsResult.value.filter((booking) => booking.status !== "cancelled")
        : [];
      const hostedEvents = eventsResult.status === "fulfilled" && Array.isArray(eventsResult.value)
        ? eventsResult.value
        : [];
      setActivity({
        bookings: bookings.length,
        tickets: bookings.reduce((total, booking) => total + (Number(booking.quantity) || 0), 0),
        eventsCreated: hostedEvents.length,
        eventsSaved: 0,
      });
    };

    loadActivity();
    return () => { active = false; };
  }, [id, isOrganizer]);

  const displayStats = { ...activity, ...stats };

  // Deterministic barcode from the user id
  const bars = useMemo(() => {
    let seed = [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
    const out = [];
    let x = 0;
    while (x < 196) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const w = 1 + (seed % 3);
      if (out.length % 2 === 0) out.push({ x, w });
      x += w + 1 + ((seed >> 5) % 2);
    }
    return out;
  }, [id]);

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(id);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch { /* clipboard unavailable */ }
  };

  const shortcuts = [
    { icon: Ticket, title: "My bookings", text: "Tickets and upcoming events", to: "my-bookings" },
    isOrganizer
      ? { icon: LayoutDashboard, title: "Organizer dashboard", text: "Bookings and event activity", to: "organizer-dashboard" }
      : { icon: Sparkles, title: "Browse events", text: "Find something to attend", to: "events" },
    isOrganizer
      ? { icon: PlusCircle, title: "Create an event", text: "Publish in a few minutes", to: "create-event" }
      : { icon: CalendarDays, title: "Categories", text: "Explore by interest", to: "categories" },
  ];

  const details = [
    { icon: Mail, label: "Email", value: user.email || "Not provided" },
    { icon: ShieldCheck, label: "Account type", value: isOrganizer ? "Organizer" : "Member", cap: true },
    { icon: CalendarDays, label: "Member since", value: since },
  ];

  const figures = [
    { value: displayStats.bookings ?? 0, label: "Bookings" },
    { value: displayStats.tickets ?? 0, label: "Tickets" },
    { value: isOrganizer ? displayStats.eventsCreated ?? 0 : displayStats.eventsSaved ?? 0, label: isOrganizer ? "Events hosted" : "Events saved" },
  ];

  return (
    <main className="pf-page">
      <div className="pf-wrap">
        <header className="pf-head">
          <div>
            <h1>Hi, {name.split(" ")[0]}</h1>
            <p>Your account, your pass, and everything you've booked.</p>
          </div>
          <span className="pf-status"><i /> Account active</span>
        </header>

        <div className="pf-grid">
          {/* ---------- Pass ---------- */}
          <aside className="pf-pass" aria-label="Membership pass">
            <div className="pf-pass-glow" />
            <div className="pf-pass-top">
              <span className="pf-pass-brand"><b>E</b> EventHub</span>
              <span className="pf-pass-tier">{isOrganizer ? "Organizer" : "Member"}</span>
            </div>

            <div className="pf-pass-body">
              <div className="pf-avatar" aria-hidden="true">{user.avatar && !avatarFailed ? <img src={user.avatar} alt="" onError={() => setAvatarFailed(true)} /> : initials}</div>
              <h2>{name}</h2>
              <p>{user.email}</p>
            </div>

            <div className="pf-pass-figures">
              {figures.map((f) => (
                <div key={f.label}><strong>{f.value}</strong><span>{f.label}</span></div>
              ))}
            </div>

            <div className="pf-pass-stub">
              <svg viewBox="0 0 196 44" preserveAspectRatio="none" aria-hidden="true">
                {bars.map((b) => <rect key={b.x} x={b.x} y="0" width={b.w} height="44" />)}
              </svg>
              <span>{id.slice(-10).toUpperCase()}</span>
            </div>
          </aside>

          {/* ---------- Right column ---------- */}
          <section className="pf-side">
            <div className="pf-card">
              <h2>Account details</h2>
              <ul className="pf-list">
                {details.map(({ icon: Icon, label, value, cap }) => (
                  <li key={label}>
                    <span className="pf-ico"><Icon size={17} /></span>
                    <div>
                      <small>{label}</small>
                    <strong style={cap ? { textTransform: "capitalize" } : undefined}>{value}</strong>
                    </div>
                  </li>
                ))}
                <li>
                  <span className="pf-ico"><Fingerprint size={17} /></span>
                  <div>
                    <small>User ID</small>
                    <strong className="pf-mono">{id}</strong>
                  </div>
                  <button className="pf-copy" onClick={copyId} aria-label="Copy user ID">
                    {copied ? <Check size={15} /> : <Copy size={15} />}
                    {copied ? "Copied" : "Copy"}
                  </button>
                </li>
              </ul>
            </div>

            <div className="pf-card">
              <h2>Quick access</h2>
              <div className="pf-actions">
                {shortcuts.map(({ icon: Icon, title, text, to }) => (
                  <button key={title} onClick={() => onNavigate(to)}>
                    <span className="pf-ico"><Icon size={18} /></span>
                    <span className="pf-action-copy"><strong>{title}</strong><small>{text}</small></span>
                    <ChevronRight size={17} className="pf-chev" />
                  </button>
                ))}
              </div>
            </div>

          </section>
        </div>
      </div>
    </main>
  );
}
