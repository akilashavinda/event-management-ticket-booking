import { useState } from "react";
import Login from "./pages/Login";
import Register from "./pages/Register";
import CreateEvent from "./pages/CreateEvent";
import Events from "./pages/Events";

function App() {
    const [page, setPage] = useState("login");

    return (
        <>
            {page === "login" && (
                <Login
                    onRegister={() => setPage("register")}
                    onCreateEvent={() => setPage("create-event")}
                    onViewEvents={() => setPage("events")}
                />
            )}

            {page === "register" && (
                <Register onLogin={() => setPage("login")} />
            )}

            {page === "create-event" && (
                <CreateEvent />
            )}

            {page === "events" && (
                <Events />
            )}
        </>
    );
}

export default App;