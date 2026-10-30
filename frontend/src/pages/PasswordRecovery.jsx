import { useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, Eye, EyeOff, KeyRound, Mail, ShieldCheck, Sparkles } from "lucide-react";
import { apiFetch } from "../api";
import "../App.css";

function RecoveryShell({ eyebrow, title, description, onBack, content }) {
    return (
        <main className="login-page recovery-page">
            <div className="login-container recovery-container">
                <section className="login-left recovery-visual">
                    <div className="login-background-image" />
                    <div className="login-overlay" />
                    <div className="brand"><div className="brand-icon">E</div><span>EventHub</span></div>
                    <div className="welcome-content recovery-visual-copy">
                        <span className="recovery-visual-kicker"><Sparkles size={14} /> YOUR NEXT CHAPTER AWAITS</span>
                        <h1>Back to the moments that matter.</h1>
                        <p>Get back to discovering events, booking tickets, and creating unforgettable experiences.</p>
                    </div>
                    <div className="recovery-visual-footer"><ShieldCheck size={16} /> A private, secure account recovery</div>
                </section>

                <section className="login-right recovery-right">
                    <div className="recovery-card">
                        <button type="button" className="recovery-back-link" onClick={onBack}>
                            <ArrowLeft size={15} /> Back to login
                        </button>
                        <div className="recovery-icon"><KeyRound size={21} /></div>
                        <span className="login-eyebrow">{eyebrow}</span>
                        <h2>{title}</h2>
                        <p className="recovery-description">{description}</p>
                        {content}
                    </div>
                </section>
            </div>
        </main>
    );
}

export function ForgotPassword({ onBack }) {
    const [email, setEmail] = useState("");
    const [notice, setNotice] = useState("");
    const [resetUrl, setResetUrl] = useState("");
    const [isError, setIsError] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const requestReset = async (event) => {
        event.preventDefault();
        setSubmitting(true);
        setNotice("");
        setResetUrl("");
        setIsError(false);

        try {
            const response = await apiFetch("/api/users/forgot-password", {
                method: "POST",
                body: JSON.stringify({ email }),
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.message || "Unable to prepare a reset link.");
            setNotice(data.message || "If an account exists for that email, a reset link is ready.");
            setResetUrl(data.resetUrl || "");
        } catch (error) {
            setIsError(true);
            setNotice(error.message || "Unable to connect to the server. Please try again.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <RecoveryShell
            eyebrow="ACCOUNT RECOVERY"
            title="Forgot your password?"
            description="Enter the email address associated with your account. We’ll send a secure reset link if it matches an account."
            onBack={onBack}
            content={(
                <>
                    <form className="recovery-form" onSubmit={requestReset}>
                        <label className="recovery-label" htmlFor="recovery-email">Email address</label>
                        <div className="recovery-input-wrap">
                            <Mail size={17} />
                            <input id="recovery-email" className="recovery-input" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required />
                        </div>
                        <button className="recovery-submit" type="submit" disabled={submitting}>
                            {submitting ? "Preparing link…" : "Send reset link"}<ArrowRight size={17} />
                        </button>
                    </form>
                    {notice && <div className={`recovery-notice ${isError ? "is-error" : "is-success"}`} role={isError ? "alert" : "status"}>
                        {!isError && <CheckCircle2 size={18} />}
                        <span>{notice}</span>
                    </div>}
                    {resetUrl && <a className="recovery-reset-link" href={resetUrl}>Continue to reset password <ArrowRight size={16} /></a>}
                    {resetUrl && <p className="recovery-development-note">Development reset link: configure SMTP in <code>backend/.env</code> to send reset links by email.</p>}
                </>
            )}
        />
    );
}

export function ResetPassword({ onBack }) {
    const token = new URLSearchParams(window.location.search).get("token") || "";
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [visible, setVisible] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [notice, setNotice] = useState("");
    const [isError, setIsError] = useState(false);
    const [complete, setComplete] = useState(false);

    const submitNewPassword = async (event) => {
        event.preventDefault();
        if (password !== confirmPassword) {
            setIsError(true);
            setNotice("Those passwords don’t match yet.");
            return;
        }
        setSubmitting(true);
        setIsError(false);
        setNotice("");

        try {
            const response = await apiFetch("/api/users/reset-password", {
                method: "POST",
                body: JSON.stringify({ token, newPassword: password }),
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.message || "This reset link is invalid or has expired.");
            setComplete(true);
            setNotice(data.message || "Your password has been updated. You can now log in.");
        } catch (error) {
            setIsError(true);
            setNotice(error.message || "Unable to connect to the server. Please try again.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <RecoveryShell
            eyebrow="SECURE YOUR ACCOUNT"
            title={complete ? "You’re all set." : "Create a new password"}
            description={complete ? "Your password has been changed securely." : "Choose a strong password you haven’t used for this account before."}
            onBack={onBack}
            content={(
                !token ? <div className="recovery-notice is-error" role="alert">This reset link is missing or invalid. Request a new one from the login page.</div>
                    : complete ? <>
                        <div className="recovery-notice is-success" role="status"><CheckCircle2 size={18} /><span>{notice}</span></div>
                        <button type="button" className="recovery-submit recovery-login-submit" onClick={onBack}>Back to login <ArrowRight size={17} /></button>
                    </>
                        : <form className="recovery-form" onSubmit={submitNewPassword}>
                            <label className="recovery-label" htmlFor="recovery-new-password">New password</label>
                            <div className="recovery-input-wrap recovery-password-wrap">
                                <KeyRound size={17} />
                                <input id="recovery-new-password" className="recovery-input" type={visible ? "text" : "password"} autoComplete="new-password" minLength={8} maxLength={72} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" required />
                                <button type="button" className="recovery-visibility" onClick={() => setVisible((value) => !value)} aria-label={visible ? "Hide password" : "Show password"}>{visible ? <EyeOff size={17} /> : <Eye size={17} />}</button>
                            </div>
                            <label className="recovery-label" htmlFor="recovery-confirm-password">Confirm new password</label>
                            <div className="recovery-input-wrap">
                                <ShieldCheck size={17} />
                                <input id="recovery-confirm-password" className="recovery-input" type={visible ? "text" : "password"} autoComplete="new-password" minLength={8} maxLength={72} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Enter it once more" required />
                            </div>
                            {notice && <div className={`recovery-notice ${isError ? "is-error" : "is-success"}`} role={isError ? "alert" : "status"}>{notice}</div>}
                            <button className="recovery-submit" type="submit" disabled={submitting}>{submitting ? "Updating password…" : "Update password"}<ArrowRight size={17} /></button>
                            <p className="recovery-password-hint">Use 8–72 characters. Your other sessions will be signed out.</p>
                        </form>
            )}
        />
    );
}
