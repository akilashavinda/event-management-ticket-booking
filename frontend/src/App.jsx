import { useEffect, useState } from "react";

import Login from "./pages/Login";
import Landing from "./pages/Landing";
import Register from "./pages/Register";
import Home from "./pages/Home";
import CreateEvent from "./pages/CreateEvent";
import Events from "./pages/Events";
import EventDetails from "./pages/EventDetails";
import MyBookings from "./pages/MyBookings";
import Profile from "./pages/Profile";
import Contact from "./pages/Contact";
import AppNavbar from "./components/AppNavbar";
import ThemeToggle from "./components/ThemeToggle";

function App() {
    const [page, setPage] = useState("landing");
    const [selectedEventId, setSelectedEventId] = useState(null);
    const isAuthenticated = Boolean(localStorage.getItem("user"));

    const navigate = (nextPage, { eventId = null, replace = false } = {}) => {
        const historyState = { eventhubPage: nextPage, eventId };
        const url = `${window.location.pathname}${window.location.search}`;

        if (replace) {
            window.history.replaceState(historyState, "", url);
        } else {
            window.history.pushState(historyState, "", url);
        }

        setSelectedEventId(eventId);
        setPage(nextPage);
    };

    useEffect(() => {
        if (!window.history.state?.eventhubPage) {
            window.history.replaceState(
                { eventhubPage: "landing", eventId: null },
                "",
                `${window.location.pathname}${window.location.search}`
            );
        }

        const handlePopState = (event) => {
            setPage(event.state?.eventhubPage || "landing");
            setSelectedEventId(event.state?.eventId || null);
        };

        window.addEventListener("popstate", handlePopState);
        return () => window.removeEventListener("popstate", handlePopState);
    }, []);

    // Logout
    const handleLogout = () => {
        localStorage.removeItem("user");
        navigate("landing", { replace: true });
    };

    return (
        <>
            {/* THEME TOGGLE (visible on every page) */}
            <ThemeToggle />
            {page !== "login" && page !== "register" && (
                <AppNavbar
                    page={page}
                    isAuthenticated={isAuthenticated}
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
                    onLoginSuccess={() => navigate("home", { replace: true })}
                    onCreateEvent={() => navigate("create-event")}
                    onViewEvents={() => navigate("events")}
                    onViewBookings={() => navigate("my-bookings")}
                />
            )}

            {/* PROFILE */}
            {page === "profile" && (
                <Profile
                    onLogout={handleLogout}
                    onViewEvents={() => navigate("events")}
                    onViewBookings={() => navigate("my-bookings")}
                    onCreateEvent={() => navigate("create-event")}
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

            {/* EVENTS */}
            {page === "events" && (
                <Events
                    onViewEvent={(eventId) => {
                        navigate("event-details", { eventId });
                    }}
                />
            )}

            {/* EVENT DETAILS */}
            {page === "event-details" && (
                <EventDetails
                    eventId={selectedEventId}
                />
            )}

            {/* MY BOOKINGS */}
            {page === "my-bookings" && (
                <MyBookings
                    onViewEvent={(eventId) => {
                        navigate("event-details", { eventId });
                    }}
                />
            )}
        </>
    );
}

export default App;
