const cors = require("cors");
const userRoutes = require("./routes/userRoutes");
const eventRoutes = require("./routes/eventRoutes");
const dns = require("dns");
const bookingRoutes = require("./routes/bookingRoutes");
dns.setServers(["1.1.1.1"]);

const express = require("express");
const mongoose = require("mongoose");
require("dotenv").config();

const app = express();

const PORT = 5000;

app.use((req, res, next) => {
    res.header("Access-Control-Allow-Origin", "*");
    res.header("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
    res.header("Access-Control-Allow-Headers", "Content-Type");

    if (req.method === "OPTIONS") {
        return res.sendStatus(204);
    }

    next();
});



app.use(express.json({ limit: "3mb" }));
app.use("/api/users", userRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/bookings", bookingRoutes);
// Test route
app.get("/", (req, res) => {
    res.send("Event Management Backend is running!");
});

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI, {
    family: 4
})
    .then(() => {
        console.log("MongoDB connected successfully");

        app.listen(PORT, () => {
            console.log(`Server running on http://localhost:${PORT}`);
        });
    })
    .catch((error) => {
    console.error("MongoDB connection failed:", error);
});
