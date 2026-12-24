import { apiFetch } from "../api";
import { useEffect, useMemo, useState } from "react";
import {
    Bell, CalendarDays, Check, ChevronRight, CircleHelp, Eye, EyeOff,
    FileText, LockKeyhole, Mail, MapPin, Moon, Palette, Phone, ShieldCheck,
    Sun, Trash2, Upload, UserRound, X,
} from "lucide-react";
import "../App.css";

const sections = [
    { id: "account", label: "Account settings", icon: UserRound },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "security", label: "Security & privacy", icon: LockKeyhole },
    { id: "appearance", label: "Appearance", icon: Palette },
    { id: "preferences", label: "Event preferences", icon: CalendarDays },
    { id: "help", label: "Help & support", icon: CircleHelp },
];

const categories = ["Music", "Technology", "Sports", "Business", "Education", "Entertainment", "Other"];
const eventTypes = ["In person", "Online", "Hybrid"];
const avatarFaces = ["👩🏻", "👨🏽", "🧑🏼‍🎤", "👩🏾‍🎨", "👨🏻‍🚀", "👩🏼‍💻", "🧑🏿‍🎓", "👨🏼‍🎤"];
const notificationOptions = [
    { id: "bookingConfirmation", title: "Booking confirmations", description: "A receipt and ticket details when your booking is confirmed.", icon: Check },
    { id: "cancellationUpdates", title: "Cancellation updates", description: "Important changes when a booking or event is cancelled.", icon: X },
    { id: "eventReminders", title: "Upcoming event reminders", description: "A reminder before an event you have booked.", icon: CalendarDays },
    { id: "announcements", title: "Event announcements & promotions", description: "News about events and experiences you may enjoy.", icon: Mail },
];

function Settings({ user = {}, onNavigate = () => {}, onLogout = () => {} }) {
    const [activeSection, setActiveSection] = useState("account");
    const [profile, setProfile] = useState({ name: user.name || "", email: user.email || "", phone: user.phone || "", avatar: user.avatar || "" });
    const [avatarFailed, setAvatarFailed] = useState(false);
    const [notifications, setNotifications] = useState({ bookingConfirmation: true, cancellationUpdates: true, eventReminders: true, announcements: false, ...(user.notifications || {}) });
    const [preferences, setPreferences] = useState({ categories: [], types: [], location: "", ...(user.eventPreferences || {}) });
    const [theme, setTheme] = useState(() => localStorage.getItem("theme") || "light");
    const [accent, setAccent] = useState(() => localStorage.getItem("eventhubAccent") || "violet");
    const [notice, setNotice] = useState({ text: "", error: false });
    const [saving, setSaving] = useState(false);
    const [upgrading, setUpgrading] = useState(false);
    const [passwords, setPasswords] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
    const [passwordVisible, setPasswordVisible] = useState({});
    const [deletePassword, setDeletePassword] = useState("");
    const [deleting, setDeleting] = useState(false);

    const role = String(user.role || "customer").toLowerCase();
    const isOrganizer = role === "organizer" || role === "admin";
    const userId = user.id || user._id;
    const initials = useMemo(() => (profile.name || "EventHub Member").trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join(""), [profile.name]);

    useEffect(() => {
        document.documentElement.setAttribute("data-theme", theme);
        document.documentElement.setAttribute("data-accent", accent);
        localStorage.setItem("theme", theme);
        localStorage.setItem("eventhubAccent", accent);
    }, [theme, accent]);

    const showNotice = (text, error = false) => setNotice({ text, error });

    const saveSettings = async (payload, successMessage) => {
        if (!userId) return showNotice("Please log in again to update your settings.", true);
        setSaving(true);
        showNotice("");
        try {
            const response = await apiFetch("/api/users/me/settings", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.message || "Unable to save settings.");
            const updatedUser = { ...user, ...data.user };
            localStorage.setItem("user", JSON.stringify(updatedUser));
            showNotice(successMessage || "Your settings have been saved.");
        } catch (error) {
            showNotice(error.message || "Unable to connect to the server.", true);
        } finally {
            setSaving(false);
        }
    };

    const becomeOrganizer = async () => {
        setUpgrading(true);
        showNotice("");
        try {
            const response = await apiFetch("/api/users/me/become-organizer", { method: "POST" });
            const data = await response.json();
            if (!response.ok) throw new Error(data.message || "Unable to enable organizer tools.");
            localStorage.setItem("user", JSON.stringify({ ...user, ...data.user }));
            window.location.reload();
        } catch (error) {
            showNotice(error.message || "Unable to connect to the server.", true);
            setUpgrading(false);
        }
    };

    const handleAvatar = (event) => {
        const file = event.target.files?.[0];
        if (!file) return;
        if (!file.type.startsWith("image/")) return showNotice("Choose an image file.", true);
        if (file.size > 1_500_000) return showNotice("Choose an image smaller than 1.5 MB.", true);
        const reader = new FileReader();
        reader.onload = () => { setAvatarFailed(false); setProfile((current) => ({ ...current, avatar: String(reader.result || "") })); };
        reader.onerror = () => showNotice("The selected image could not be opened.", true);
        reader.readAsDataURL(file);
    };

    const togglePreference = (field, value) => {
        setPreferences((current) => ({
            ...current,
            [field]: current[field].includes(value)
                ? current[field].filter((item) => item !== value)
                : [...current[field], value],
        }));
    };

    const changePassword = async (event) => {
        event.preventDefault();
        if (passwords.newPassword.length < 8) return showNotice("Your new password must be at least 8 characters.", true);
        if (passwords.newPassword !== passwords.confirmPassword) return showNotice("The new passwords do not match.", true);
        setSaving(true);
        showNotice("");
        try {
            const response = await apiFetch("/api/users/me/change-password", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ currentPassword: passwords.currentPassword, newPassword: passwords.newPassword }),
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.message || "Unable to update password.");
            if (data.token) localStorage.setItem("authToken", data.token);
            setPasswords({ currentPassword: "", newPassword: "", confirmPassword: "" });
            showNotice("Password updated successfully.");
        } catch (error) {
            showNotice(error.message || "Unable to connect to the server.", true);
        } finally {
            setSaving(false);
        }
    };

    const deleteAccount = async (event) => {
        event.preventDefault();
        if (!window.confirm("Delete your EventHub account? Your bookings will be removed. Hosted events will remain but will no longer have an organizer attached. This cannot be undone.")) return;
        setDeleting(true);
        showNotice("");
        try {
            const response = await apiFetch("/api/users/me", {
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ password: deletePassword }),
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.message || "Unable to delete account.");
            localStorage.removeItem("user");
            onLogout();
        } catch (error) {
            showNotice(error.message || "Unable to connect to the server.", true);
            setDeleting(false);
        }
    };

    const toggleVisibility = (field) => setPasswordVisible((current) => ({ ...current, [field]: !current[field] }));

    const renderAccount = () => (
        <>
            <div className="settings-profile-banner">
                <div className="settings-banner-art" />
                <label className="settings-avatar-upload" htmlFor="settings-avatar-file" title="Upload profile photo"><Upload size={15} /><span>Change photo</span></label>
                <input id="settings-avatar-file" type="file" accept="image/*" onChange={handleAvatar} />
            </div>
            <div className="settings-profile-heading">
                <div className="settings-avatar">{profile.avatar && !avatarFailed && (profile.avatar.startsWith("data:image") || profile.avatar.startsWith("http")) ? <img src={profile.avatar} alt="Profile" onError={() => setAvatarFailed(true)} /> : ["👩🏻", "👨🏽", "🧑🏼‍🎤", "👩🏾‍🎨", "👨🏻‍🚀", "👩🏼‍💻", "🧑🏿‍🎓", "👨🏼‍🎤"].includes(profile.avatar) ? profile.avatar : initials || <UserRound size={26} />}</div>
                <div><span className="settings-section-kicker">YOUR ACCOUNT</span><h2>Profile</h2><p>Update your photo and personal details.</p></div>
                <span className="settings-role-pill">{isOrganizer ? "Organizer" : "Member"}</span>
            </div>
            <div className="settings-face-picker"><div><strong>Choose an avatar</strong><small>Select a face to personalize your profile.</small></div><div role="group" aria-label="Choose an avatar face">{avatarFaces.map((face, index) => <button type="button" key={face} aria-label={`Choose avatar ${index + 1}`} aria-pressed={profile.avatar === face} className={profile.avatar === face ? "selected" : ""} onClick={() => { setAvatarFailed(false); setProfile((current) => ({ ...current, avatar: face })); }}>{face}</button>)}</div></div>
            {!isOrganizer && <button type="button" className="settings-primary-button settings-upgrade-button" onClick={becomeOrganizer} disabled={upgrading}>{upgrading ? "Setting up…" : "Become an organizer"}</button>}
            <form className="settings-form" onSubmit={(event) => { event.preventDefault(); saveSettings({ ...profile, eventPreferences: { ...preferences, location: preferences.location } }); }}>
                <label>Full name<input required maxLength="100" value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} placeholder="Your full name" /></label>
                <label>Email address<input required type="email" value={profile.email} onChange={(event) => setProfile({ ...profile, email: event.target.value })} placeholder="you@example.com" /></label>
                <label>Phone number<input type="tel" maxLength="40" value={profile.phone} onChange={(event) => setProfile({ ...profile, phone: event.target.value })} placeholder="Add your phone number" /></label>
                <label>Preferred city or area<input maxLength="100" value={preferences.location} onChange={(event) => setPreferences({ ...preferences, location: event.target.value })} placeholder="Where you like to attend events" /></label>
                <div className="settings-account-interests"><strong>Event interests</strong><small>Pick categories to personalize event suggestions.</small><div className="settings-chip-list">{categories.map((category) => <button type="button" key={category} aria-pressed={preferences.categories.includes(category)} className={preferences.categories.includes(category) ? "selected" : ""} onClick={() => togglePreference("categories", category)}>{category}</button>)}</div></div>
                <div className="settings-form-footer"><span>Your account was created {user.createdAt ? new Date(user.createdAt).toLocaleDateString(undefined, { month: "long", year: "numeric" }) : "recently"}.</span><button className="settings-primary-button" disabled={saving}>{saving ? "Saving…" : "Save changes"}</button></div>
            </form>
        </>
    );

    const renderNotifications = () => (
        <>
            <div className="settings-panel-heading"><span className="settings-section-kicker">STAY IN THE LOOP</span><h2>Notification settings</h2><p>Choose which EventHub updates you’d like to receive.</p></div>
            <div className="settings-toggle-list">
                {notificationOptions.map(({ id, title, description, icon: Icon }) => (
                    <label className="settings-toggle-row" key={id}><span className="settings-row-icon"><Icon size={17} /></span><span className="settings-row-copy"><strong>{title}</strong><small>{description}</small></span><input type="checkbox" checked={Boolean(notifications[id])} onChange={(event) => setNotifications({ ...notifications, [id]: event.target.checked })} /><span className="settings-switch" /></label>
                ))}
            </div>
            <p className="settings-help-note">Your choices are saved to your account. Email delivery will require an email service to be connected to the project.</p>
            <button className="settings-primary-button" disabled={saving} onClick={() => saveSettings({ notifications }, "Notification preferences saved.")}>{saving ? "Saving…" : "Save notification settings"}</button>
        </>
    );

    const renderSecurity = () => (
        <>
            <div className="settings-panel-heading"><span className="settings-section-kicker">PROTECT YOUR ACCOUNT</span><h2>Security & privacy</h2><p>Update your password and review account access.</p></div>
            <form className="settings-security-form" onSubmit={changePassword}>
                <h3>Change password</h3>
                {["currentPassword", "newPassword", "confirmPassword"].map((field) => {
                    const label = field === "currentPassword" ? "Current password" : field === "newPassword" ? "New password" : "Confirm new password";
                    return <label key={field}>{label}<span className="settings-password-field"><input required minLength={field === "currentPassword" ? undefined : 8} type={passwordVisible[field] ? "text" : "password"} value={passwords[field]} onChange={(event) => setPasswords({ ...passwords, [field]: event.target.value })} autoComplete={field === "currentPassword" ? "current-password" : "new-password"} /><button type="button" onClick={() => toggleVisibility(field)} aria-label={passwordVisible[field] ? "Hide password" : "Show password"}>{passwordVisible[field] ? <EyeOff size={16} /> : <Eye size={16} />}</button></span></label>;
                })}
                <button className="settings-primary-button" disabled={saving}>{saving ? "Updating…" : "Update password"}</button>
            </form>
            <div className="settings-session-note"><ShieldCheck size={18} /><div><strong>Active sessions</strong><p>Session management isn’t available because EventHub doesn’t currently track signed-in devices.</p></div></div>
            <form className="settings-danger-zone" onSubmit={deleteAccount}>
                <div><span className="settings-section-kicker">IRREVERSIBLE</span><h3>Delete account</h3><p>Your bookings will be removed. Hosted events will remain available without an organizer attached.</p></div>
                <label>Confirm with your password<input required type="password" value={deletePassword} onChange={(event) => setDeletePassword(event.target.value)} autoComplete="current-password" /></label>
                <button className="settings-delete-button" disabled={deleting}><Trash2 size={15} />{deleting ? "Deleting…" : "Delete my account"}</button>
            </form>
        </>
    );

    const renderAppearance = () => (
        <>
            <div className="settings-panel-heading"><span className="settings-section-kicker">MAKE IT YOURS</span><h2>Appearance</h2><p>Choose how EventHub looks on this device.</p></div>
            <div className="settings-choice-section"><div><strong>Color mode</strong><small>Choose a light or dark interface.</small></div><div className="settings-theme-choices"><button className={theme === "light" ? "selected" : ""} onClick={() => setTheme("light")}><Sun size={17} />Light</button><button className={theme === "dark" ? "selected" : ""} onClick={() => setTheme("dark")}><Moon size={17} />Dark</button></div></div>
            <div className="settings-choice-section"><div><strong>Accent color</strong><small>Personalize buttons and highlights.</small></div><div className="settings-accent-choices" role="group" aria-label="Accent color">
                {[{ id: "violet", color: "#6c47ff", label: "Violet" }, { id: "ocean", color: "#008eaa", label: "Ocean" }, { id: "rose", color: "#d84d8e", label: "Rose" }, { id: "emerald", color: "#0c9468", label: "Emerald" }].map((option) => <button key={option.id} title={option.label} aria-label={`${option.label} accent`} aria-pressed={accent === option.id} className={accent === option.id ? "selected" : ""} style={{ "--swatch": option.color }} onClick={() => setAccent(option.id)}><i />{accent === option.id && <Check size={13} />}</button>)}
            </div></div>
            <p className="settings-help-note">Your appearance choices are saved on this device and apply across EventHub.</p>
        </>
    );

    const renderPreferences = () => (
        <>
            <div className="settings-panel-heading"><span className="settings-section-kicker">EVENTS FOR YOU</span><h2>Event preferences</h2><p>Tell us what you enjoy. These preferences can guide recommendations.</p></div>
            <div className="settings-preference-group"><label className="settings-group-title">Favorite categories</label><div className="settings-chip-list">{categories.map((category) => <button type="button" key={category} aria-pressed={preferences.categories.includes(category)} className={preferences.categories.includes(category) ? "selected" : ""} onClick={() => togglePreference("categories", category)}>{category}</button>)}</div></div>
            <div className="settings-preference-group"><label className="settings-group-title">Preferred event type</label><div className="settings-chip-list">{eventTypes.map((type) => <button type="button" key={type} aria-pressed={preferences.types.includes(type)} className={preferences.types.includes(type) ? "selected" : ""} onClick={() => togglePreference("types", type)}>{type}</button>)}</div></div>
            <label className="settings-location-field">Preferred location<span><MapPin size={16} /><input value={preferences.location} maxLength="100" onChange={(event) => setPreferences({ ...preferences, location: event.target.value })} placeholder="City or area" /></span></label>
            <button className="settings-primary-button" disabled={saving} onClick={() => saveSettings({ eventPreferences: preferences }, "Event preferences saved.")}>{saving ? "Saving…" : "Save preferences"}</button>
        </>
    );

    const renderHelp = () => (
        <>
            <div className="settings-panel-heading"><span className="settings-section-kicker">WE’RE HERE TO HELP</span><h2>Help & support</h2><p>Find answers or reach the EventHub team.</p></div>
            <div className="settings-faq-list">
                <details><summary>Where can I find my tickets?</summary><p>Open <strong>More → My bookings</strong> to see your confirmed reservations and event details.</p></details>
                <details><summary>How do I create or manage an event?</summary><p>Use <strong>More → Create event</strong> to publish an event. Your hosted events and booking totals appear in the Organizer dashboard.</p></details>
                <details><summary>How do I update my account information?</summary><p>Use the Account settings section to update your name, email, phone number, and profile image.</p></details>
            </div>
            <button className="settings-support-card" onClick={() => onNavigate("contact")}><span className="settings-row-icon"><Mail size={17} /></span><span><strong>Contact support</strong><small>Send us a message and we’ll help you out.</small></span><ChevronRight size={17} /></button>
            <div className="settings-policy-links"><details><summary><FileText size={15} /> Terms and conditions</summary><p>Use EventHub respectfully. Event details and ticket availability are provided by organizers and may change. Review the event’s booking details before you reserve a ticket.</p></details><details><summary><ShieldCheck size={15} /> Privacy policy</summary><p>EventHub stores the account details and preferences you choose to provide so the app can support profiles, bookings, and event discovery. Contact support to ask about your account data.</p></details></div>
        </>
    );

    const renderActivePanel = () => ({
        account: renderAccount,
        notifications: renderNotifications,
        security: renderSecurity,
        appearance: renderAppearance,
        preferences: renderPreferences,
        help: renderHelp,
    }[activeSection] || renderAccount)();

    return (
        <main className="settings-page">
            <header className="settings-page-heading"><div><span className="settings-section-kicker">EVENTHUB ACCOUNT</span><h1>Settings</h1><p>Manage your profile, preferences, and account security.</p></div><span className="settings-active-account"><i /> Account active</span></header>
            <div className="settings-layout">
                <aside className="settings-sidebar" aria-label="Settings sections">
                    <span className="settings-sidebar-label">PREFERENCES</span>
                    {sections.map(({ id, label, icon: Icon }) => <button key={id} className={activeSection === id ? "active" : ""} onClick={() => { setActiveSection(id); showNotice(""); }}><Icon size={16} />{label}{activeSection === id && <ChevronRight size={14} className="settings-sidebar-chevron" />}</button>)}
                    <div className="settings-sidebar-tip"><span><Phone size={15} /></span><p>Need a hand?<button onClick={() => onNavigate("contact")}>Contact support</button></p></div>
                </aside>
                <section className="settings-panel" aria-live="polite">
                    {notice.text && <div className={`settings-notice ${notice.error ? "error" : ""}`} role="status">{notice.text}</div>}
                    {renderActivePanel()}
                </section>
            </div>
        </main>
    );
}

export default Settings;
