
const { io } = require("socket.io-client");

const URL = process.env.TEST_URL || "http://localhost:5000";
const TOTAL_CLIENTS = 50;

const clients = [];
const connected = new Set();
const results = new Map();

let ready = false;

console.log("Starting 50-client Socket.IO test...");

for (let i = 0; i < TOTAL_CLIENTS; i++) {
    const socket = io(URL, {
        transports: ["websocket"],
        forceNew: true,
        reconnection: false
    });

    clients.push(socket);

    socket.on("connect", () => {
        connected.add(i);

        console.log(
            `Connected: ${connected.size}/${TOTAL_CLIENTS}`
        );

        if (connected.size === TOTAL_CLIENTS) {
            ready = true;

            console.log("\nAll 50 clients connected!");
            console.log("Waiting for ball events...\n");
        }
    });

    socket.on("ballUpdate", (data) => {
        if (!ready || !data?.ball) return;

        const ball = data.ball;
        const key = `${data.matchId}:${ball.sequence}`;

        if (!results.has(key)) {
            const result = new Map();

            results.set(key, result);

            setTimeout(() => {
                const delays = [...result.values()];
                const maximum = delays.length
                    ? Math.max(...delays)
                    : Infinity;

                const passed =
                    result.size === TOTAL_CLIENTS &&
                    maximum <= 1000;

                console.log("\n===== TEST RESULT =====");
                console.log("Ball sequence:", ball.sequence);
                console.log(
                    `Received: ${result.size}/${TOTAL_CLIENTS}`
                );
                console.log(
                    "Maximum latency:", maximum, "ms"
                );
                console.log(
                    "Result:", passed ? "PASS" : "FAIL"
                );
                console.log("=======================\n");
            }, 1500);
        }

        const result = results.get(key);

        if (!result.has(i)) {
            const latency =
                Date.now() -
                new Date(ball.timestamp).getTime();

            result.set(i, latency);
        }
    });

    socket.on("disconnect", () => {
        connected.delete(i);
        ready = false;
        console.log(`Client ${i + 1} disconnected`);
    });

    socket.on("connect_error", (error) => {
        console.log(
            `Client ${i + 1}: ${error.message}`
        );
    });
}

process.on("SIGINT", () => {
    clients.forEach(socket => socket.disconnect());
    process.exit(0);
});
