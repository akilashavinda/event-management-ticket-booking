import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { apiFetch } from "../api";
import { ArrowUpRight, Award, CalendarDays, Check, CircleHelp, Clock3, MapPin, MessageCircle, Send, ShieldCheck, UsersRound, Video } from "lucide-react";
import EventImage from "../components/EventImage";
import "../App.css";

function readUser() {
    try { return JSON.parse(localStorage.getItem("user") || "null"); } catch { return null; }
}

function toEmbedUrl(raw = "") {
    try {
        const url = new URL(raw);
        if (url.hostname === "youtu.be") return `https://www.youtube-nocookie.com/embed/${url.pathname.slice(1)}`;
        if (url.hostname.endsWith("youtube.com") && url.pathname === "/watch") {
            const video = url.searchParams.get("v");
            return video ? `https://www.youtube-nocookie.com/embed/${video}` : raw;
        }
        if (url.hostname.endsWith("youtube.com") && url.pathname.startsWith("/live/")) return `https://www.youtube-nocookie.com/embed/${url.pathname.split("/")[2]}`;
        return raw;
    } catch { return raw; }
}

function OnlineEventRoom({ eventId, onReplaySelect }) {
    const user = useMemo(readUser, []);
    const [room, setRoom] = useState(null);
    const [error, setError] = useState("");
    const [activeTab, setActiveTab] = useState("chat");
    const [chat, setChat] = useState([]);
    const [questions, setQuestions] = useState([]);
    const [attendees, setAttendees] = useState([]);
    const [replays, setReplays] = useState([]);
    const [messageText, setMessageText] = useState("");
    const [sending, setSending] = useState(false);
    const [answering, setAnswering] = useState("");
    const [certificate, setCertificate] = useState(null);
    const [certificateError, setCertificateError] = useState("");
    const joinedRef = useRef(false);
    const latestHeartbeat = useRef(0);
    const [now, setNow] = useState(Date.now());
    const userId = user?.id || user?._id;

    const loadRoom = useCallback(async () => {
        try {
            let response = await apiFetch(`/api/online/${eventId}/room`);
            let data = await response.json();
            if (!response.ok && [401, 403].includes(response.status)) {
                const replayResponse = await apiFetch(`/api/online/${eventId}/public-recording`);
                const replayData = await replayResponse.json();
                if (replayResponse.ok) {
                    response = replayResponse;
                    data = replayData;
                }
            }
            if (!response.ok) throw new Error(data.message || "Could not open the online event.");
            setRoom(data);
            setError("");
            if (data.canJoin && !data.isOrganizer && !joinedRef.current) {
                joinedRef.current = true;
                const joined = await apiFetch(`/api/online/${eventId}/join`, { method: "POST" });
                const joinedData = await joined.json();
                if (!joined.ok) throw new Error(joinedData.message || "Could not record event attendance.");
                setRoom((current) => current ? { ...current, attendanceSeconds: joinedData.attendanceSeconds || current.attendanceSeconds } : current);
                latestHeartbeat.current = Date.now();
            }
        } catch (loadError) { setError(loadError.message || "Unable to connect to the server."); }
    }, [eventId]);

    const loadReplayLibrary = useCallback(async () => {
        const replayMap = new Map();
        try {
            const response = await apiFetch("/api/events?featuredRecordings=true&page=1&pageSize=24");
            const data = await response.json();
            if (response.ok) for (const item of data.events || []) if (item.hasPublicReplay) replayMap.set(String(item._id), { ...item, isPublicRecording: true });
        } catch { /* Personal recordings can still be shown if featured recordings are unavailable. */ }
        if (userId) {
            try {
                const response = await apiFetch(`/api/bookings/user/${encodeURIComponent(userId)}`);
                const bookings = await response.json();
                if (response.ok && Array.isArray(bookings)) for (const booking of bookings) {
                    const item = booking.event;
                    const isPastReplay = item && ["Online", "Hybrid"].includes(item.eventType)
                        && Boolean(item.onlineDetails?.recordingUrl)
                        && Date.now() > new Date(item.date).getTime() + 12 * 60 * 60 * 1000;
                    if (booking.status === "confirmed" && isPastReplay && !replayMap.has(String(item._id))) replayMap.set(String(item._id), item);
                }
            } catch { /* Keep featured recordings visible when bookings cannot load. */ }
        }
        setReplays([...replayMap.values()].sort((first, second) => new Date(second.date) - new Date(first.date)));
    }, [userId]);

    useEffect(() => {
        joinedRef.current = false;
        setRoom(null);
        setChat([]);
        setQuestions([]);
        setAttendees([]);
        setCertificate(null);
        loadRoom();
        const roomTimer = window.setInterval(loadRoom, 30000);
        const clockTimer = window.setInterval(() => setNow(Date.now()), 1000);
        return () => { window.clearInterval(roomTimer); window.clearInterval(clockTimer); };
    }, [eventId, loadRoom]);

    useEffect(() => {
        if (room?.canWatchRecording) loadReplayLibrary();
    }, [room?.canWatchRecording, room?.isPublicRecording, eventId, loadReplayLibrary]);

    const loadMessages = useCallback(async (kind) => {
        try {
            const response = await apiFetch(`/api/online/${eventId}/messages?kind=${kind}`);
            const data = await response.json();
            if (response.ok) kind === "chat" ? setChat(data) : setQuestions(data);
        } catch { /* Keep the last conversation visible during brief network interruptions. */ }
    }, [eventId]);

    useEffect(() => {
        if (!room?.canJoin) return undefined;
        loadMessages("chat");
        loadMessages("question");
        const messagesTimer = window.setInterval(() => {
            loadMessages("chat");
            loadMessages("question");
        }, 4000);
        const heartbeatTimer = window.setInterval(async () => {
            if (room.isOrganizer || !joinedRef.current) return;
            try {
                const response = await apiFetch(`/api/online/${eventId}/join`, { method: "POST" });
                const data = await response.json();
                if (response.ok) {
                    latestHeartbeat.current = Date.now();
                    setRoom((current) => current ? { ...current, attendanceSeconds: data.attendanceSeconds || current.attendanceSeconds } : current);
                }
            } catch { /* The next heartbeat retries attendance tracking. */ }
        }, 30000);
        return () => { window.clearInterval(messagesTimer); window.clearInterval(heartbeatTimer); };
    }, [room?.canJoin, room?.isOrganizer, eventId, loadMessages]);

    useEffect(() => {
        if (!room?.isOrganizer || (!room?.canJoin && !room?.canWatchRecording)) return undefined;
        const loadAttendees = async () => {
            try {
                const response = await apiFetch(`/api/online/${eventId}/attendees`);
                const data = await response.json();
                if (response.ok) setAttendees(data);
            } catch { /* Organizer view will refresh on the next interval. */ }
        };
        loadAttendees();
        const timer = window.setInterval(loadAttendees, 15000);
        return () => window.clearInterval(timer);
    }, [room?.isOrganizer, room?.canJoin, room?.canWatchRecording, eventId]);

    const sendMessage = async (event) => {
        event.preventDefault();
        const text = messageText.trim();
        if (!text || sending) return;
        setSending(true);
        try {
            const response = await apiFetch(`/api/online/${eventId}/messages`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ kind: activeTab, text })
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.message || "Could not send that message.");
            setMessageText("");
            if (activeTab === "chat") setChat((current) => [...current, data].slice(-100));
            else setQuestions((current) => [...current, data].slice(-100));
        } catch (sendError) { setError(sendError.message || "Unable to send your message."); }
        finally { setSending(false); }
    };

    const answerQuestion = async (questionId, answer) => {
        if (!answer.trim()) return;
        setAnswering(questionId);
        try {
            const response = await apiFetch(`/api/online/${eventId}/messages/${questionId}/answer`, {
                method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ answer })
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.message || "Could not save your answer.");
            setQuestions((current) => current.map((question) => question._id === questionId ? data : question));
        } catch (answerError) { setError(answerError.message || "Unable to answer this question."); }
        finally { setAnswering(""); }
    };

    const requestCertificate = async () => {
        setCertificateError("");
        try {
            const response = await apiFetch(`/api/online/${eventId}/certificate`, { method: "POST" });
            const data = await response.json();
            if (!response.ok) throw new Error(data.message || "Certificate not available yet.");
            setCertificate(data);
        } catch (certificateRequestError) { setCertificateError(certificateRequestError.message || "Unable to issue certificate."); }
    };

    if (error && !room) return <main className="online-room-page"><div className="online-room-state error">{error}</div></main>;
    if (!room) return <main className="online-room-page"><div className="online-room-state">Checking your ticket and preparing your event room…</div></main>;

    const event = room.event;
    const eventTime = new Date(event.date).getTime();
    const eventEnded = now > eventTime + 12 * 60 * 60 * 1000;
    const minutesToStart = Math.max(0, Math.ceil((eventTime - now) / 60000));
    const streamUrl = event.onlineDetails.streamUrl ? toEmbedUrl(event.onlineDetails.streamUrl) : "";
    const recordingUrl = event.onlineDetails.recordingUrl ? toEmbedUrl(event.onlineDetails.recordingUrl) : "";
    const mediaUrl = eventEnded ? recordingUrl : streamUrl;
    const attendedMinutes = Math.floor((room.attendanceSeconds || 0) / 60);
    const eligibleForCertificate = eventEnded && attendedMinutes >= Number(event.onlineDetails.minimumAttendanceMinutes || 5);
    const visibleMessages = activeTab === "chat" ? chat : questions;
    const isReplayView = room.canWatchRecording && !room.canJoin;

    return <main className="online-room-page">
        <header className="online-room-header"><div><span className="online-room-eyebrow"><Video size={13} /> {room.isPublicRecording ? "FEATURED VIDEO" : "ONLINE EVENT ROOM"}</span><h1>{event.title}</h1>{room.isPublicRecording ? <p><Video size={14} /> Published by {event.onlineDetails.recordingSource || "the original channel"}</p> : <p><CalendarDays size={14} />{new Date(event.date).toLocaleString(undefined, { dateStyle: "full", timeStyle: "short" })}<span>·</span>{room.isOrganizer ? "Organizer studio" : "Ticket confirmed · access protected"}</p>}</div><span className={`online-room-live-pill ${room.canJoin ? "live" : "waiting"}`}><i />{room.canJoin ? "LIVE NOW · ENTER BELOW" : room.canWatchRecording ? "RECORDING READY" : eventEnded ? "EVENT FINISHED" : `STARTS ${new Date(event.date).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`}</span></header>

        {room.isPublicRecording && <div className="online-featured-recording-note"><Video size={15} /><span><strong>Featured video</strong> · Published by {event.onlineDetails.recordingSource || "the original channel"}. This video is hosted by its publisher and is not an EventHub event recording.</span></div>}

        {!room.isOrganizer && !room.isPublicRecording && !isReplayView && <section className="online-room-explainer" aria-label="How to join this online event"><div className={room.canJoin || room.canWatchRecording || eventEnded ? "complete" : "current"}><span>1</span><div><strong>Ticket confirmed</strong><small>Your booking gives you access to this room.</small></div></div><div className={`online-journey-line ${room.canJoin || room.canWatchRecording || eventEnded ? "complete" : ""}`} /><div className={room.canJoin ? "current" : room.canWatchRecording || eventEnded ? "complete" : "upcoming-step"}><span>2</span><div><strong>{room.canJoin ? "Session is live" : room.canWatchRecording ? "Watch the replay" : eventEnded ? "Session finished" : "Wait for the start time"}</strong><small>{room.canJoin ? "The stream and live conversation are available below." : room.canWatchRecording ? "The organizer's recording is ready below." : eventEnded ? "The live session has ended." : `Entry opens ${new Date(event.date).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}.`}</small></div></div><div className={`online-journey-line ${room.canWatchRecording ? "complete" : ""}`} /><div className={room.canWatchRecording ? "current" : "upcoming-step"}><span>3</span><div><strong>{room.canWatchRecording ? "Replay available" : eventEnded ? "Replay not posted" : "Join and participate"}</strong><small>{room.canWatchRecording ? "Watch the session recording in the player." : eventEnded ? "The organizer has not added a recording yet." : "When the event starts, use the meeting or stream controls below."}</small></div></div></section>}

        {(room.canJoin || room.canWatchRecording) ? <div className={`online-room-layout ${room.canJoin ? "" : "recording-only"} ${isReplayView ? "online-replay-layout" : ""}`}>
            {isReplayView && <aside className="online-replay-sidebar"><div className="online-replay-sidebar-heading"><span>EVENTHUB LIBRARY</span><h2>Featured recordings</h2><p>Choose another recording to watch.</p><small>{replays.length} {replays.length === 1 ? "recording" : "recordings"}</small></div><div className="online-replay-list">{replays.length ? replays.map((item) => <button className={`online-replay-item ${String(item._id) === String(eventId) ? "selected" : ""}`} type="button" key={item._id} onClick={() => onReplaySelect?.(item._id)} aria-current={String(item._id) === String(eventId) ? "page" : undefined}><EventImage src={item.image} alt="" category={item.category} className="online-replay-thumb" /><span className="online-replay-item-copy"><small>{item.category || "ONLINE EVENT"}{item.isPublicRecording ? " · FEATURED" : ""}</small><strong>{item.title}</strong><span>{item.recordingSource || "Event recording"}</span></span><span className="online-replay-play"><Video size={14} /></span></button>) : <div className="online-replay-empty">No other recordings are available yet.</div>}</div></aside>}
            <section className="online-stage-column">
                <div className="online-video-stage">
                    {mediaUrl ? <>
                        {/\.(mp4|webm|ogg)(\?.*)?$/i.test(mediaUrl) ? <video src={mediaUrl} controls playsInline /> : <iframe src={mediaUrl} title={`${event.title} ${eventEnded ? "recording" : "live stream"}`} allow="autoplay; encrypted-media; picture-in-picture; fullscreen; display-capture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />}
                        <span className="online-video-label"><i />{eventEnded ? "EVENT RECORDING" : "LIVE STREAM"}</span>
                    </> : <div className="online-stage-placeholder"><span><Video size={26} /></span><h2>{eventEnded ? "Replay not available yet" : "The stream player will appear here"}</h2><p>{eventEnded ? "The organizer has not added a recording. You can still use the meeting link if one is available." : room.canJoin ? "The organizer has not added an embedded livestream. Use the meeting button below to join the session." : "This event has no embedded stream link yet. The meeting link, if provided, will be available when the event starts."}</p>{!eventEnded && !room.canJoin && <small className="online-stage-note">The player and meeting link unlock at the event start time.</small>}</div>}
                </div>
                <section className="online-session-details"><div><span className="online-room-kicker">SESSION ACCESS</span><h2>{eventEnded ? "Watch the recording" : "You’re in the room"}</h2><p>{room.isPublicRecording ? `Featured video from ${event.onlineDetails.recordingSource || "its publisher"}.` : room.isOrganizer ? "Your guests can now see the stream and use the conversation panel." : `Attendance tracked · ${attendedMinutes} minute${attendedMinutes === 1 ? "" : "s"} recorded so far`}</p></div>
                    {event.onlineDetails.joinUrl && !eventEnded && <a className="online-join-provider" href={event.onlineDetails.joinUrl} target="_blank" rel="noreferrer"><ArrowUpRight size={15} /> Open meeting & screen sharing</a>}
                    {eligibleForCertificate && !certificate && <button className="online-certificate-button" type="button" onClick={requestCertificate}><Award size={16} /> Get attendance certificate</button>}
                    {certificateError && <small className="online-certificate-error">{certificateError}</small>}
                </section>
                {isReplayView && <section className="online-recording-about"><div className="online-recording-about-heading"><div><span>{room.isPublicRecording ? "VIDEO INFORMATION" : "EVENT INFORMATION"}</span><h2>{event.title}</h2></div><span className="online-recording-category">{event.category || event.eventType}</span></div><p>{event.description || "Watch the recording from this completed online event."}</p><div className="online-recording-meta">{room.isPublicRecording ? <span><Video size={15} /><small>PUBLISHED BY</small><strong>{event.onlineDetails.recordingSource || "Original publisher"}</strong></span> : <span><CalendarDays size={15} /><small>EVENT DATE</small><strong>{new Date(event.date).toLocaleDateString("en-LK", { day: "numeric", month: "long", year: "numeric" })}</strong></span>}<span><MapPin size={15} /><small>LOCATION</small><strong>{event.location || "Online event"}</strong></span><span><Video size={15} /><small>FORMAT</small><strong>{event.eventType || "Online"}</strong></span></div></section>}
                {room.isOrganizer && <section className="online-attendee-panel"><div className="online-attendee-heading"><div><span className="online-room-kicker">LIVE ATTENDANCE</span><h3><UsersRound size={16} /> Participants joined</h3></div><strong>{attendees.length}</strong></div>
                    {attendees.length ? <div className="online-attendee-list">{attendees.map((attendee) => <div key={attendee._id}><span className="online-attendee-avatar">{(attendee.user?.name || attendee.user?.email || "A").slice(0,1).toUpperCase()}</span><strong>{attendee.user?.name || attendee.user?.email || "Attendee"}</strong><small>{Math.floor(attendee.totalSeconds / 60)} min</small>{attendee.certificateIssuedAt && <span className="online-cert-issued"><Check size={12} /> Certificate</span>}</div>)}</div> : <p className="online-empty-note">Attendee names appear as they enter the room.</p>}
                </section>}
            </section>

            {room.canJoin && <aside className="online-conversation-panel"><div className="online-conversation-tabs"><button type="button" className={activeTab === "chat" ? "active" : ""} onClick={() => setActiveTab("chat")}><MessageCircle size={15} /> Live chat</button><button type="button" className={activeTab === "question" ? "active" : ""} onClick={() => setActiveTab("question")}><CircleHelp size={15} /> Q&amp;A</button></div>
                <div className="online-conversation-caption">{activeTab === "chat" ? "Say hello to the other participants." : "Ask the organizer a question during the session."}</div>
                <div className="online-message-list" aria-live="polite">{visibleMessages.length ? visibleMessages.map((message) => <article className={`online-message ${message.user?._id === user?.id || message.user?._id === user?._id ? "mine" : ""}`} key={message._id}><div><strong>{message.user?.name || "Participant"}</strong><time>{new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</time></div><p>{message.text}</p>{activeTab === "question" && message.answer && <section className="online-answer"><span>ORGANIZER ANSWER</span><p>{message.answer}</p></section>}{activeTab === "question" && room.isOrganizer && !message.answer && <form className="online-answer-form" onSubmit={(formEvent) => { formEvent.preventDefault(); const answer = new FormData(formEvent.currentTarget).get("answer"); answerQuestion(message._id, answer); formEvent.currentTarget.reset(); }}><input name="answer" maxLength="1200" required placeholder="Write a reply…" /><button type="submit" disabled={answering === message._id} aria-label="Reply to question"><Send size={13} /></button></form>}</article>) : <div className="online-empty-conversation"><span>{activeTab === "chat" ? <MessageCircle size={20} /> : <CircleHelp size={20} />}</span><strong>{activeTab === "chat" ? "Start the conversation" : "No questions yet"}</strong><small>{activeTab === "chat" ? "Your message will appear here." : "Ask the first question when you're ready."}</small></div>}</div>
                <form className="online-message-form" onSubmit={sendMessage}><input value={messageText} onChange={(event) => setMessageText(event.target.value)} maxLength="1200" placeholder={activeTab === "chat" ? "Write a message…" : "Ask a question…"} aria-label={activeTab === "chat" ? "Write a chat message" : "Ask a question"} /><button type="submit" disabled={sending || !messageText.trim()} aria-label="Send"><Send size={16} /></button></form>
            </aside>}
        </div> : <section className="online-room-upcoming"><span className="online-upcoming-icon">{eventEnded ? <Video size={25} /> : <Clock3 size={25} />}</span><span className="online-room-kicker">{eventEnded ? "SESSION COMPLETE" : "YOUR ONLINE TICKET IS READY"}</span><h2>{eventEnded ? recordingUrl ? "The recording is ready" : "Thanks for joining us" : "Your virtual seat is reserved"}</h2><p>{eventEnded ? recordingUrl ? "The session recording is now available to watch." : "Check back later. The organizer can add a recording to your booking." : minutesToStart > 0 ? `The Join Event button will activate when the session starts · ${new Date(event.date).toLocaleString()}` : "The live room is opening now."}</p>
            {!eventEnded && event.onlineDetails.joinUrl && <span className="online-room-reminder"><ShieldCheck size={15} /> Entry is restricted to confirmed ticket holders</span>}
            {eventEnded && eligibleForCertificate && !certificate && <button className="online-certificate-button" type="button" onClick={requestCertificate}><Award size={16} /> Get attendance certificate</button>}
            {certificateError && <small className="online-certificate-error">{certificateError}</small>}
        </section>}

        {certificate && <div className="online-certificate-overlay"><section className="online-certificate" role="dialog" aria-modal="true" aria-label="Attendance certificate"><span className="certificate-brand">EVENTHUB · CERTIFICATE OF PARTICIPATION</span><Award size={45} /><p>This certificate is proudly presented to</p><h2>{certificate.attendee}</h2><p>for participating in</p><h3>{certificate.event}</h3><small>Issued {new Date(certificate.issuedAt).toLocaleDateString()} · Certificate ID {certificate.code}</small><div><button type="button" onClick={() => window.print()}>Print / Save PDF</button><button type="button" onClick={() => setCertificate(null)}>Close</button></div></section></div>}
    </main>;
}

export default OnlineEventRoom;
