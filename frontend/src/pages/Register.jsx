import { apiFetch } from "../api";
import { useState } from "react";
import "../App.css";

function Register({ onLogin }) {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [role, setRole] = useState("customer");
    const [message, setMessage] = useState("");

    const handleRegister = async (e) => {
        e.preventDefault();

        try {
            const response = await apiFetch(
                "/api/users/register",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        name,
                        email,
                        password,
                        role
                    })
                }
            );

            const data = await response.json();

            if (response.ok) {
                setMessage("Registration successful!");
            } else {
                setMessage(data.message || "Registration failed");
            }

        } catch (error) {
            console.error("Registration error:", error);
            setMessage("Unable to connect to the server");
        }
    };

    return (
        <div className="login-page">

            <div className="login-container">

                <div className="login-left">
                    <div className="brand">
                        <div className="brand-icon">E</div>
                        <span>EventHub</span>
                    </div>

                    <div className="welcome-content">
                        <h1>
                            Join.<br />
                            Discover.<br />
                            Experience.
                        </h1>

                        <p>
                            Create your account and discover amazing
                            events and unforgettable experiences.
                        </p>
                    </div>
                </div>

                <div className="login-right">

                    <div className="login-card">

                        <h2>Create Account</h2>

                        <p className="login-subtitle">
                            Register to start booking events
                        </p>

                        <form onSubmit={handleRegister}>

                            <div className="input-group">
                                <label>Full Name</label>

                                <input
                                    type="text"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="Enter your full name"
                                    required
                                />
                            </div>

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
                                    placeholder="Create a password"
                                    minLength="8"
                                    maxLength="72"
                                    required
                                />
                            </div>

                            <div className="input-group">
                                <label>Account type</label>
                                <select value={role} onChange={(event) => setRole(event.target.value)}>
                                    <option value="customer">Attendee</option>
                                    <option value="organizer">Event organizer</option>
                                </select>
                            </div>

                            <button type="submit" className="login-button">
                                Create Account
                            </button>

                        </form>

                        {message && (
                            <p className="login-message">
                                {message}
                            </p>
                        )}

                        <div className="register-text">
    Already have an account?
    <a
        href="#"
        onClick={(e) => {
            e.preventDefault();
            onLogin();
        }}
    >
        {" "}Login
    </a>
</div>

                    </div>

                </div>

            </div>

        </div>
    );
}

export default Register;
