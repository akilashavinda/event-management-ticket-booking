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
import Settings from "./pages/Settings";
import EventDetails from "./pages/EventDetails";
import MyBookings from "./pages/MyBookings";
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
    return query.get("page") === "reset-password" && query.get("token")
        ? "reset-password"
        : "landing";
}

function App() {
    const [page, setPage] = useState(getInitialPage);
    const [selectedEventId, setSelectedEventId] = useState(null);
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
                { eventhubPage: page, eventId: null, categoryName: null },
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
                    onLoginSuccess={(destination = "home") => navigate(destination, { replace: true })}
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
                />
            )}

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
