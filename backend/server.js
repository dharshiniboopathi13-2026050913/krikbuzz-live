
const express = require("express");
const cors = require("cors");
const http = require("http");
const mongoose = require("mongoose");
const { Server } = require("socket.io");
const { WebSocketServer, WebSocket } = require("ws");

require("dotenv").config();

const matchRoutes = require("./routes/matchRoutes");
const authRoutes = require("./routes/authRoutes");
const predictionRoutes = require("./routes/predictionRoutes");
const chatRoutes = require("./routes/chatRoutes");
const Match = require("./models/Match");
const { startSimulator } = require("./services/simulatorService");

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
const wss = new WebSocketServer({
    noServer: true
});

server.on("upgrade", (request, socket, head) => {
    const url = new URL(
        request.url,
        "http://localhost"
    );

    if (url.pathname === "/ws") {
        wss.handleUpgrade(request, socket, head, (ws) => {
            wss.emit("connection", ws, request);
        });
    }
});

app.set("wss", wss);
wss.on("connection", async (ws, request) => {
    try {
        const url = new URL(
            request.url,
            "http://localhost"
        );

        const matchId = url.searchParams.get("matchId") || "demo";
        const since = Number(url.searchParams.get("since") ?? 0);

        if (!Number.isSafeInteger(since) || since < 0) {
            return ws.close(1008, "Invalid sequence");
        }

        ws.pending = [];
        ws.replaying = true;
        ws.matchId = matchId;

        const match = matchId === "demo"
            ? await Match.findOne({
                venue: "Krikbuzz Automatic Demo"
            })
            : await Match.findById(matchId);

        if (!match) {
            return ws.close(1008, "Match not found");
        }

        ws.matchId = match.venue === "Krikbuzz Automatic Demo"
            ? "demo"
            : match._id.toString();

        ws.lastSeq = since;

        const replay = match.balls
            .filter(ball => ball.sequence > since)
            .map(ball => ({
                type: "ball",
                matchId: ws.matchId,
                seq: ball.sequence,
                ball: {
                    ...ball.toObject(),
                    seq: ball.sequence
                }
            }));

        const events = [...replay, ...ws.pending]
    .filter(event => event.matchId === ws.matchId)
    .sort((a, b) => a.seq - b.seq);

        for (const event of events) {
            if (event.seq > ws.lastSeq &&
                ws.readyState === WebSocket.OPEN) {
                ws.send(JSON.stringify(event));
                ws.lastSeq = event.seq;
            }
        }

        ws.pending = [];
        ws.replaying = false;

    } catch (error) {
        ws.close(1011, "Unable to load match");
    }
});

function broadcastEvent(data) {
    for (const client of wss.clients) {
        if (client.readyState !== WebSocket.OPEN) {
            continue;
        }

        if (client.replaying) {
            client.pending.push(data);
            continue;
        }

        if (client.matchId !== data.matchId) {
            continue;
        }

        if (data.seq > client.lastSeq) {
            client.send(JSON.stringify(data));
            client.lastSeq = data.seq;
        }
    }
}

app.set("broadcastEvent", broadcastEvent);

// Match API
app.use("/api/matches", matchRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/predictions", predictionRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/matches", predictionRoutes);
app.use("/api/matches", chatRoutes);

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
    .then(async () => {
        console.log("MongoDB Connected Successfully!");

        const match = await Match.findOneAndUpdate(
            { venue: "Krikbuzz Automatic Demo" },
            {
                $setOnInsert: {
                    team1: "India",
                    team2: "England",
                    status: "Live",
                    venue: "Krikbuzz Automatic Demo",
                    matchDate: new Date()
                }
            },
            { upsert: true, new: true }
        );

        startSimulator(app, match._id.toString());
    })
    .catch((err) => {
        console.log("MongoDB or Simulator Error:", err.message);
    });

// Start server
const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
    console.log(`Krikbuzz Live server running on port ${PORT}`);
    console.log("Socket.IO server is ready!");
});

