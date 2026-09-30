import { useState } from "react";
import "../App.css";
function Login({ onRegister, onCreateEvent, onViewEvents }) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [message, setMessage] = useState("");

    const handleLogin = async (e) => {
        e.preventDefault();

        try {
            const response = await fetch("http://localhost:5000/api/users/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    email: email,
                    password: password
                })
            });

            const data = await response.json();

            console.log(data);

            if (response.ok) {
                setMessage("Login successful!");
            } else {
                setMessage(data.message || "Login failed");
            }

        } catch (error) {
            console.error("Login error:", error);
            setMessage("Unable to connect to the server");
        }
    };

    return (
        <div className="login-page">

            <div className="login-container">

                <div className="login-left">
                    <div className="login-background-image"></div>
<div className="login-overlay"></div>
                    <div className="brand">
                        <div className="brand-icon">E</div>
                        <span>EventHub</span>
                    </div>

                    <div className="welcome-content">
                        <h1>Discover.<br />Experience.<br />Remember.</h1>

                        <p>
                            Find amazing events, book your tickets,
                            and create unforgettable experiences.
                        </p>
                    </div>
                </div>

                <div className="login-right">

                    <div className="login-card">

                        <h2>Welcome Back</h2>

                        <p className="login-subtitle">
                            Login to continue to your account
                        </p>

                        <form onSubmit={handleLogin}>

                            <div className="input-group">
                                <label>Email Address</label>

                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="Enter your email"
                                    required
                                />
                            </div>

                            <div className="input-group">
                                <label>Password</label>

                                <input
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Enter your password"
                                    required
                                />
                            </div>

                            <div className="forgot-password">
                                <a href="#">Forgot password?</a>
                            </div>

                            <button type="submit" className="login-button">
                                Login
                            </button>

                        </form>

                        {message && (
                            <p className="login-message">
                                {message}
                            </p>
                        )}

                   <div className="register-text">
    Don't have an account?
    <a
        href="#"
        onClick={(e) => {
            e.preventDefault();
            onRegister();
        }}
    >
        {" "}Register
    </a>
</div>

<div className="register-text">
    <a
        href="#"
        onClick={(e) => {
            e.preventDefault();
            onCreateEvent();
        }}
    >
        Create an Event
    </a>
</div>
<div className="register-text">
    <a
        href="#"
        onClick={(e) => {
            e.preventDefault();
            onViewEvents();
        }}
    >
        Explore Events
    </a>
</div>

                    </div>

                </div>

            </div>

        </div>
    );
}

export default Login;