import { useEffect, useState } from "react";

import Login from "./pages/Login";
import Landing from "./pages/Landing";
import Register from "./pages/Register";
import Home from "./pages/Home";
import CreateEvent from "./pages/CreateEvent";
import Events from "./pages/Events";
import Categories from "./pages/Categories";
import CategoryDetail from "./pages/CategoryDetail";
import OrganizerDashboard from "./pages/OrganizerDashboard";
import OrganizerCheckIn from "./pages/OrganizerCheckIn";
import OnlineEventRoom from "./pages/OnlineEventRoom";
import Settings from "./pages/Settings";
import EventDetails from "./pages/EventDetails";
import MyBookings from "./pages/MyBookings";
import PaymentResult from "./pages/PaymentResult";
import Profile from "./pages/Profile";
import Contact from "./pages/Contact";
import { ForgotPassword, ResetPassword } from "./pages/PasswordRecovery";
import AppNavbar from "./components/AppNavbar";
import ThemeToggle from "./components/ThemeToggle";
import { apiFetch } from "./api";

function getStoredUser() {
    try {
        return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
        return null;
    }
}

function getInitialPage() {
    const query = new URLSearchParams(window.location.search);
    if (query.get("page") === "reset-password" && query.get("token")) return "reset-password";
    if (query.get("page") === "online-room" && query.get("eventId")) return "online-room";
    if (query.get("page") === "payment-result" && query.get("orderId")) return "payment-result";
    return "landing";
}

function App() {
    const [page, setPage] = useState(getInitialPage);
    const [selectedEventId, setSelectedEventId] = useState(() => new URLSearchParams(window.location.search).get("eventId"));
    const [selectedCategoryName, setSelectedCategoryName] = useState(null);
    const currentUser = getStoredUser();
    const isAuthenticated = Boolean(currentUser);

    const navigate = (nextPage, { eventId = null, categoryName = null, replace = false } = {}) => {
        const historyState = { eventhubPage: nextPage, eventId, categoryName };
        const nextUrl = new URL(window.location.href);
        if (nextUrl.searchParams.get("page") === "reset-password" && nextPage !== "reset-password") {
            nextUrl.searchParams.delete("page");
            nextUrl.searchParams.delete("token");
        }
        if (nextPage === "online-room" && eventId) {
            nextUrl.searchParams.set("page", "online-room");
            nextUrl.searchParams.set("eventId", eventId);
        } else if (nextPage !== "online-room" && nextUrl.searchParams.get("page") === "online-room") {
            nextUrl.searchParams.delete("page");
            nextUrl.searchParams.delete("eventId");
        }
        if (nextUrl.searchParams.get("page") === "payment-result" && nextPage !== "payment-result") {
            nextUrl.searchParams.delete("page");
            nextUrl.searchParams.delete("orderId");
            nextUrl.searchParams.delete("outcome");
        }
        const url = `${nextUrl.pathname}${nextUrl.search}`;

        if (replace) {
            window.history.replaceState(historyState, "", url);
        } else {
            window.history.pushState(historyState, "", url);
        }

        setSelectedEventId(eventId);
        setSelectedCategoryName(categoryName);
        setPage(nextPage);
    };

    useEffect(() => {
        if (!window.history.state?.eventhubPage) {
            window.history.replaceState(
                { eventhubPage: page, eventId: new URLSearchParams(window.location.search).get("eventId"), categoryName: null },
                "",
                `${window.location.pathname}${window.location.search}`
            );
        }

        const handlePopState = (event) => {
            setPage(event.state?.eventhubPage || "landing");
            setSelectedEventId(event.state?.eventId || null);
            setSelectedCategoryName(event.state?.categoryName || null);
        };

        window.addEventListener("popstate", handlePopState);
        return () => window.removeEventListener("popstate", handlePopState);
    }, []);

    // Logout
    const handleLogout = () => {
        if (localStorage.getItem("authToken")) {
            apiFetch("/api/users/logout", { method: "POST" }).catch(() => {});
        }
        localStorage.removeItem("user");
        localStorage.removeItem("authToken");
        navigate("landing", { replace: true });
    };

    return (
        <>
            {/* THEME TOGGLE (visible on every page) */}
            <ThemeToggle />
            {!(["login", "register", "forgot-password", "reset-password"].includes(page)) && (
                <AppNavbar
                    page={page}
                    isAuthenticated={isAuthenticated}
                    isOrganizer={["organizer", "admin"].includes(String(currentUser?.role || "").toLowerCase())}
                    onNavigate={(nextPage) => navigate(nextPage)}
                    onLogout={handleLogout}
                />
            )}

            {/* PUBLIC LANDING PAGE */}
            {page === "landing" && (
                <Landing
                    onLogin={() => navigate("login")}
                    onViewEvents={() => navigate("events")}
                    onContact={() => navigate("contact")}
                />
            )}

            {/* LOGIN */}
            {page === "login" && (
                <Login
                    onRegister={() => navigate("register")}
                    onForgotPassword={() => navigate("forgot-password")}
                    onLoginSuccess={(destination = "home") => navigate(page === "online-room" ? "online-room" : destination, { eventId: page === "online-room" ? selectedEventId : null, replace: true })}
                />
            )}

            {page === "forgot-password" && (
                <ForgotPassword onBack={() => navigate("login")} />
            )}

            {page === "reset-password" && (
                <ResetPassword onBack={() => navigate("login")} />
            )}

            {/* PROFILE */}
            {page === "profile" && (
                <Profile
                    user={currentUser || {}}
                    onNavigate={(nextPage) => navigate(nextPage)}
                />
            )}

            {/* CONTACT */}
            {page === "contact" && (
                <Contact
                    onLogin={isAuthenticated ? undefined : () => navigate("login")}
                    onViewEvents={() => navigate("events")}
                    onViewBookings={isAuthenticated ? () => navigate("my-bookings") : () => navigate("login")}
                    onCreateEvent={() => navigate("create-event")}
                />
            )}

            {/* REGISTER */}
            {page === "register" && (
                <Register
                    onLogin={() => navigate("login")}
                />
            )}

            {/* HOME */}
            {page === "home" && (
                <Home
                    onViewEvents={() => navigate("events")}
                    onViewCategories={() => navigate("categories")}
                    onViewBookings={() => navigate("my-bookings")}
                    onContact={() => navigate("contact")}
                    onCreateEvent={() => navigate("create-event")}
                    onViewEvent={(eventId) => {
                        navigate("event-details", { eventId });
                    }}
                />
            )}

            {/* CREATE EVENT */}
            {page === "create-event" && (
                <CreateEvent />
            )}

            {page === "organizer-dashboard" && (
                <OrganizerDashboard
                    onCreateEvent={() => navigate("create-event")}
                    onViewEvent={(eventId) => navigate("event-details", { eventId })}
                    onOpenOnline={(eventId) => navigate("online-room", { eventId })}
                />
            )}

            {page === "organizer-check-in" && <OrganizerCheckIn />}
            {page === "online-room" && <OnlineEventRoom eventId={selectedEventId} onReplaySelect={(eventId) => navigate("online-room", { eventId })} />}

            {page === "settings" && (
                <Settings
                    user={currentUser || {}}
                    onNavigate={(nextPage) => navigate(nextPage)}
                    onLogout={handleLogout}
                />
            )}

            {/* EVENTS */}
            {page === "events" && (
                <Events
                    onViewEvent={(eventId) => {
                        navigate("event-details", { eventId });
                    }}
                    onWatchRecording={(eventId) => navigate("online-room", { eventId })}
                />
            )}

            {/* EVENT CATEGORIES */}
            {page === "categories" && (
                <Categories
                    onSelectCategory={(categoryName) => navigate("category-detail", { categoryName })}
                />
            )}

            {page === "category-detail" && (
                <CategoryDetail
                    categoryName={selectedCategoryName}
                    onBack={() => navigate("categories")}
                    onViewEvent={(eventId) => navigate("event-details", { eventId })}
                />
            )}

            {/* EVENT DETAILS */}
            {page === "event-details" && (
                <EventDetails
                    eventId={selectedEventId}
                />
            )}

            {page === "payment-result" && (
                <PaymentResult
                    orderId={new URLSearchParams(window.location.search).get("orderId")}
                    onViewBookings={() => navigate("my-bookings")}
                    onExploreEvents={() => navigate("events")}
                />
            )}

            {/* MY BOOKINGS */}
            {page === "my-bookings" && (
                <MyBookings
                    onViewEvent={(eventId) => {
                        navigate("event-details", { eventId });
                    }}
                    onJoinOnline={(eventId) => navigate("online-room", { eventId })}
                />
            )}
        </>
    );
}

export default App;
