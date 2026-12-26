
const express = require("express");
const cors = require("cors");
const http = require("http");
const mongoose = require("mongoose");
const { Server } = require("socket.io");

require("dotenv").config();

const matchRoutes = require("./routes/matchRoutes");
const authRoutes = require("./routes/authRoutes");
const predictionRoutes = require("./routes/predictionRoutes");
const chatRoutes = require("./routes/chatRoutes");

const app = express();
const server = http.createServer(app);

// Socket.IO configuration
const io = new Server(server, {
    cors: {
        origin: process.env.FRONTEND_URL || "http://localhost:5173",
        methods: ["GET", "POST"]
    }
});

// Middleware
app.use(cors());
app.use(express.json());

// Make Socket.IO available to routes
app.set("io", io);

// Match API
app.use("/api/matches", matchRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/predictions", predictionRoutes);
app.use("/api/chat", chatRoutes);

// Health API
app.get("/api/health", (req, res) => {
    res.json({
        status: "ok",
        message: "Krikbuzz Live server is running!",
        database: mongoose.connection.readyState === 1
            ? "Connected"
            : "Disconnected"
    });
});

// Socket.IO connection
io.on("connection", (socket) => {
    console.log("Client connected:", socket.id);

    socket.on("disconnect", () => {
        console.log("Client disconnected:", socket.id);
    });
});

// MongoDB connection
mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log("MongoDB Connected Successfully!");
    })
    .catch((err) => {
        console.log("MongoDB Connection Error:", err.message);
    });

// Start server
const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
    console.log(`Krikbuzz Live server running on port ${PORT}`);
    console.log("Socket.IO server is ready!");
});
