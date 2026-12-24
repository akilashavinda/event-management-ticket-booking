import { useCallback, useEffect, useRef, useState } from "react";
import { apiFetch } from "../api";
import { Camera, CheckCircle2, CircleAlert, ScanLine, Search, ShieldCheck, TicketCheck, XCircle } from "lucide-react";
import "../App.css";

function readUser() {
    try { return JSON.parse(localStorage.getItem("user") || "null"); } catch { return null; }
}

function OrganizerCheckIn() {
    const user = readUser();
    const userId = user?.id || user?._id;
    const [events, setEvents] = useState([]);
    const [eventId, setEventId] = useState("");
    const [loadingEvents, setLoadingEvents] = useState(true);
    const [cameraOn, setCameraOn] = useState(false);
    const [manualCode, setManualCode] = useState("");
    const [result, setResult] = useState(null);
    const [checking, setChecking] = useState(false);
    const processing = useRef(false);
    const scannerRef = useRef(null);
    const [scanPaused, setScanPaused] = useState(false);

    useEffect(() => {
        let active = true;
        const load = async () => {
            try {
                const response = await apiFetch(`/api/events/organizer/${encodeURIComponent(userId || "")}`);
                const data = await response.json();
                if (!response.ok) throw new Error(data.message || "Could not load your events.");
                if (active) {
                    const today = new Date();
                    today.setHours(0, 0, 0, 0);
                    const eligible = (Array.isArray(data) ? data : []).filter((event) => new Date(event.date) >= today);
                    setEvents(eligible);
                    if (eligible.length) setEventId(eligible[0]._id);
                }
            } catch (error) {
                if (active) setResult({ valid: false, message: error.message || "Could not load your events." });
            } finally { if (active) setLoadingEvents(false); }
        };
        if (userId) load();
        else setLoadingEvents(false);
        return () => { active = false; };
    }, [userId]);

    const checkTicket = useCallback(async (rawCode) => {
        const ticketCode = String(rawCode || "").trim();
        if (!eventId) return setResult({ valid: false, message: "Choose one of your upcoming events first." });
        if (!/^[a-f0-9]{48}$/i.test(ticketCode)) return setResult({ valid: false, message: "That does not look like an EventHub ticket QR code." });
        if (processing.current) return;
        processing.current = true;
        setChecking(true);
        setResult(null);
        try {
            const response = await apiFetch("/api/bookings/check-in", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ eventId, ticketCode })
            });
            const data = await response.json();
            setResult({ valid: response.ok, message: data.message || (response.ok ? "Ticket accepted." : "Ticket could not be validated."), ticket: data.ticket });
            if (response.ok) setManualCode("");
        } catch {
            setResult({ valid: false, message: "Unable to reach the server. Check your connection and try again." });
        } finally {
            processing.current = false;
            setChecking(false);
        }
    }, [eventId]);

    useEffect(() => {
        if (!cameraOn || !eventId) return undefined;
        let active = true;
        let scanner;
        import("html5-qrcode").then(({ Html5QrcodeScanner }) => {
            if (!active) return;
            scanner = new Html5QrcodeScanner("eventhub-qr-reader", { fps: 10, qrbox: { width: 230, height: 230 }, rememberLastUsedCamera: true }, false);
            scannerRef.current = scanner;
            scanner.render((decodedText) => {
                if (processing.current) return;
                scanner.pause(true);
                setScanPaused(true);
                checkTicket(decodedText);
            }, () => {});
        }).catch(() => setResult({ valid: false, message: "Camera scanner could not load. Enter the ticket code manually instead." }));
        return () => { active = false; scannerRef.current = null; scanner?.clear().catch(() => {}); };
    }, [cameraOn, eventId, checkTicket]);

    const activeEvent = events.find((event) => event._id === eventId);

    return <main className="checkin-page">
        <section className="checkin-hero"><span className="checkin-eyebrow">EVENTHUB ORGANIZER TOOLS</span><h1>Fast entry.<br /><span>Great first impressions.</span></h1><p>Scan each guest’s digital ticket and securely validate their entry.</p></section>
        <section className="checkin-panel">
            <header className="checkin-panel-heading"><span className="checkin-icon"><ScanLine size={19} /></span><div><h2>Ticket check-in</h2><p>Only tickets for events you organize can be accepted.</p></div><span className="checkin-secure"><ShieldCheck size={14} /> SECURE</span></header>
            <label className="checkin-event-select">Select event<select value={eventId} onChange={(event) => { setEventId(event.target.value); setResult(null); setCameraOn(false); }} disabled={loadingEvents || !events.length}><option value="">{loadingEvents ? "Loading your events…" : events.length ? "Choose an event" : "No upcoming events"}</option>{events.map((event) => <option key={event._id} value={event._id}>{event.title} · {new Date(event.date).toLocaleDateString()}</option>)}</select></label>
            {activeEvent && <div className="checkin-active-event"><TicketCheck size={15} /><span>{activeEvent.title}</span><small>{new Date(activeEvent.date).toLocaleString()}</small></div>}
            {!cameraOn ? <button type="button" className="checkin-camera-start" onClick={() => { setResult(null); setScanPaused(false); setCameraOn(true); }} disabled={!eventId}><Camera size={17} /> Open camera scanner</button> : <div className="checkin-scanner-wrap"><div id="eventhub-qr-reader" />{scanPaused && <button type="button" className="checkin-camera-stop" onClick={() => { setResult(null); setScanPaused(false); scannerRef.current?.resume(); }}><ScanLine size={15} /> Scan next ticket</button>}<button type="button" className="checkin-camera-stop" onClick={() => setCameraOn(false)}><XCircle size={15} /> Close scanner</button></div>}
            <div className="checkin-divider"><span>OR ENTER THE CODE</span></div>
            <form className="checkin-manual-form" onSubmit={(event) => { event.preventDefault(); checkTicket(manualCode); }}><label htmlFor="checkin-code">Ticket code</label><div><input id="checkin-code" value={manualCode} onChange={(event) => setManualCode(event.target.value)} placeholder="48-character ticket code" autoComplete="off" /><button type="submit" disabled={!eventId || checking || !manualCode.trim()}><Search size={15} /> {checking ? "Checking…" : "Validate"}</button></div></form>
            {result && <div className={`checkin-result ${result.valid ? "success" : "error"}`} role="status">{result.valid ? <CheckCircle2 size={20} /> : <CircleAlert size={20} />}<div><strong>{result.message}</strong>{result.ticket && <p>{result.ticket.attendee} · {result.ticket.type} · {result.ticket.seat}</p>}</div></div>}
        </section>
        <p className="checkin-footnote">Each ticket is single-use. Once accepted, its code is marked as checked in.</p>
    </main>;
}

export default OrganizerCheckIn;
