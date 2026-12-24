import { apiFetch } from "../api";
import { useState } from "react";
import { ArrowRight, CalendarPlus, Compass, TicketCheck } from "lucide-react";
import "../App.css";

function Login({
    onRegister,
    onLoginSuccess,
    onForgotPassword,
}) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [message, setMessage] = useState("");
    const [continueTo, setContinueTo] = useState("");

    const handleLogin = async (e) => {
        e.preventDefault();

        try {
            const response = await apiFetch(
                "/api/users/login",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        email: email,
                        password: password,
                    }),
                }
            );

            const data = await response.json();

            console.log(data);

            if (response.ok) {
                localStorage.setItem("authToken", data.token);
                // Save logged-in user
                localStorage.setItem(
                    "user",
                    JSON.stringify(data.user)
                );

                console.log(
                    "Logged-in user:",
                    data.user
                );

                // Go to Home page
                onLoginSuccess(continueTo || "home");
            } else {
                setMessage(
                    data.message || "Login failed"
                );
            }
        } catch (error) {
            console.error("Login error:", error);

            setMessage(
                "Unable to connect to the server"
            );
        }
    };

    return (
        <div className="login-page">

            <div className="login-container">

                {/* ================= LEFT SIDE ================= */}

                <div className="login-left">

                    <div className="login-background-image"></div>

                    <div className="login-overlay"></div>

                    <div className="brand">

                        <div className="brand-icon">
                            E
                        </div>

                        <span>
                            EventHub
                        </span>

                    </div>

                    <div className="welcome-content">

                        <h1>
                            Discover.
                            <br />
                            Experience.
                            <br />
                            Remember.
                        </h1>

                        <p>
                            Find amazing events, book your tickets,
                            and create unforgettable experiences.
                        </p>

                    </div>

                </div>


                {/* ================= RIGHT SIDE ================= */}

                <div className="login-right">

                    <div className="login-card">

                        <div className="login-eyebrow">YOUR NEXT GREAT NIGHT STARTS HERE</div>

                        <h2>
                            Welcome Back
                        </h2>

                        <p className="login-subtitle">
                            Login to continue to your account
                        </p>


                        {/* ================= LOGIN FORM ================= */}

                        <form onSubmit={handleLogin}>

                            <div className="input-group">

                                <label>
                                    Email Address
                                </label>

                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) =>
                                        setEmail(e.target.value)
                                    }
                                    placeholder="Enter your email"
                                    required
                                />

                            </div>


                            <div className="input-group">

                                <label>
                                    Password
                                </label>

                                <input
                                    type="password"
                                    value={password}
                                    onChange={(e) =>
                                        setPassword(e.target.value)
                                    }
                                    placeholder="Enter your password"
                                    required
                                />

                            </div>


                            <div className="forgot-password">

                                <a href="#forgot-password" onClick={(e) => { e.preventDefault(); onForgotPassword(); }}>
                                    Forgot password?
                                </a>

                            </div>


                            <button
                                type="submit"
                                className="login-button"
                            >
                                Login
                            </button>

                        </form>


                        {/* ================= LOGIN MESSAGE ================= */}

                        {message && (
                            <p className="login-message">
                                {message}
                            </p>
                        )}


                        {/* ================= REGISTER ================= */}

                        <div className="register-text">

                            Don't have an account?{" "}

                            <a
                                href="#"
                                onClick={(e) => {
                                    e.preventDefault();
                                    onRegister();
                                }}
                            >
                                Register
                            </a>

                        </div>


                        {/* ================= CREATE EVENT ================= */}

                        <div className="login-divider"><span>OR GET STARTED</span></div>

                        <div className="login-shortcuts">
                            <button type="button" className="login-shortcut" onClick={() => { setContinueTo("create-event"); setMessage("Log in above to continue to Create an event."); }}>
                                <span className="login-shortcut-icon"><CalendarPlus size={18} /></span>
                                <span className="login-shortcut-copy"><strong>Create an event</strong><small>Bring people together</small></span>
                                <ArrowRight className="login-shortcut-arrow" size={16} />
                            </button>
                            <button type="button" className="login-shortcut" onClick={() => { setContinueTo("events"); setMessage("Log in above to continue to Explore events."); }}>
                                <span className="login-shortcut-icon"><Compass size={18} /></span>
                                <span className="login-shortcut-copy"><strong>Explore events</strong><small>Find your next experience</small></span>
                                <ArrowRight className="login-shortcut-arrow" size={16} />
                            </button>
                            <button type="button" className="login-shortcut" onClick={() => { setContinueTo("my-bookings"); setMessage("Log in above to continue to My bookings."); }}>
                                <span className="login-shortcut-icon"><TicketCheck size={18} /></span>
                                <span className="login-shortcut-copy"><strong>My bookings</strong><small>Your plans, all in one place</small></span>
                                <ArrowRight className="login-shortcut-arrow" size={16} />
                            </button>
                        </div>

                    </div>

                </div>

            </div>

        </div>
    );
}

export default Login;
