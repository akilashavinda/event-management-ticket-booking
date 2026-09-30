import { useState } from "react";
import Login from "./pages/Login";
import Register from "./pages/Register";
import CreateEvent from "./pages/CreateEvent";
import Events from "./pages/Events";
import EventDetails from "./pages/EventDetails";
import MyBookings from "./pages/MyBookings";
function App() {
 const [page, setPage] = useState("login");
const [selectedEventId, setSelectedEventId] = useState(null);
    return (
        <>
            {page === "login" && (
                <Login
                    onRegister={() => setPage("register")}
                    onCreateEvent={() => setPage("create-event")}
                    onViewEvents={() => setPage("events")}
                    onViewBookings={() => setPage("my-bookings")}
                />
            )}

            {page === "register" && (
                <Register onLogin={() => setPage("login")} />
            )}

            {page === "create-event" && (
                <CreateEvent />
            )}

           {page === "events" && (
    <Events
        onViewEvent={(eventId) => {
            setSelectedEventId(eventId);
            setPage("event-details");
        }}
    />
)}
           {page === "event-details" && (
    <EventDetails eventId={selectedEventId} />
)}
{page === "my-bookings" && (
    <MyBookings
        onViewEvent={(eventId) => {
            setSelectedEventId(eventId);
            setPage("event-details");
        }}
    />
)}
        </>
    );
}

export default App;