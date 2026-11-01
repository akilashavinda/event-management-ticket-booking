import { useEffect, useState } from "react";
import { CheckCircle2, CircleAlert, LoaderCircle, Ticket } from "lucide-react";
import { apiFetch } from "../api";
import "../App.css";

function PaymentResult({ orderId, onViewBookings, onExploreEvents }) {
    const [result, setResult] = useState({ state: "checking", message: "Waiting for secure payment confirmation…" });

    useEffect(() => {
        if (!orderId) {
            setResult({ state: "error", message: "Payment reference is missing." });
            return undefined;
        }
        let active = true;
        let attempts = 0;
        const poll = async () => {
            try {
                const response = await apiFetch(`/api/payments/orders/${encodeURIComponent(orderId)}`);
                const data = await response.json();
                if (!active) return;
                if (!response.ok) {
                    setResult({ state: "error", message: data.message || "Unable to check payment status." });
                    return;
                }
                if (data.paymentStatus === "paid" && data.status === "confirmed") {
                    setResult({ state: "success", message: `Your ${data.event || "event"} tickets are confirmed.`, total: data.total });
                    return;
                }
                if (["failed", "expired"].includes(data.paymentStatus) || data.status === "cancelled") {
                    setResult({ state: "error", message: data.paymentStatus === "expired" ? "This payment session expired. Please choose your tickets again." : "The payment was not completed. No tickets were confirmed." });
                    return;
                }
                attempts += 1;
                if (attempts >= 20) {
                    setResult({ state: "pending", message: "Payment is still being verified. Refresh this page in a moment or check My bookings." });
                    return;
                }
                window.setTimeout(poll, 2000);
            } catch {
                if (active) setResult({ state: "pending", message: "We could not reach the server to confirm payment. Check My bookings shortly." });
            }
        };
        poll();
        return () => { active = false; };
    }, [orderId]);

    const success = result.state === "success";
    const pending = result.state === "checking" || result.state === "pending";
    return <main className="payment-result-page"><section className={`payment-result-card ${success ? "is-success" : result.state === "error" ? "is-error" : ""}`}>
        <div className="payment-result-symbol">{success ? <CheckCircle2 size={32} /> : pending ? <LoaderCircle size={32} className="payment-result-spinner" /> : <CircleAlert size={32} />}</div>
        <span className="payment-result-eyebrow">EVENTHUB · PAYMENT STATUS</span>
        <h1>{success ? "You’re all set" : pending ? "Confirming your payment" : "Payment not confirmed"}</h1>
        <p>{result.message}</p>
        {success && result.total != null && <div className="payment-result-total">Paid <strong>LKR {Number(result.total).toLocaleString("en-LK", { minimumFractionDigits: 2 })}</strong></div>}
        <div className="payment-result-actions">
            {success && <button type="button" className="payment-result-primary" onClick={onViewBookings}><Ticket size={17} /> View my tickets</button>}
            {!success && <button type="button" className="payment-result-primary" onClick={onExploreEvents}>Explore events</button>}
            {pending && <button type="button" className="payment-result-secondary" onClick={onViewBookings}>Check my bookings</button>}
        </div>
        {orderId && <small className="payment-result-reference">Reference: {orderId}</small>}
    </section></main>;
}

export default PaymentResult;
