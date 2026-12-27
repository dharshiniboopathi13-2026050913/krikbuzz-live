
const express = require("express");
const { authenticate, adminOnly } = require("../middleware/authMiddleware");

const router = express.Router();
const Match = require("../models/Match");
router.param("id", async (req, res, next, id) => {
    try {
        if (id === "demo") {
            const match = await Match.findOne({
                venue: "Krikbuzz Automatic Demo"
            });

            if (!match) {
                return res.status(404).json({
                    message: "Demo match not found"
                });
            }

            req.params.id = match._id.toString();
        }

        next();
    } catch (error) {
        next(error);
    }
});
const { generateCommentary } = require("../services/commentaryService");
const {
    processPredictions
} = require("../services/predictionService");

// GET - Get all matches
router.get("/", async (req, res) => {
    try {
        const matches = await Match.find();
        res.json(matches);
    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

// POST - Create match (Admin only)
router.post("/", authenticate, adminOnly, async (req, res) => {
    try {
        const {
            team1, team2, score1, score2,
            overs1, overs2, status, venue, matchDate
        } = req.body;

        const newMatch = new Match({
            team1, team2, score1, score2,
            overs1, overs2, status, venue, matchDate
        });

        const savedMatch = await newMatch.save();

        res.status(201).json(savedMatch);
    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
});

// GET - Get match by ID
router.get("/:id", async (req, res) => {
    try {
        const match = await Match.findById(req.params.id);

        if (!match) {
            return res.status(404).json({
                message: "Match not found"
            });
        }

        res.json(match);
    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
});

// PUT - Update match metadata (Admin only)
router.put("/:id", authenticate, adminOnly, async (req, res) => {
    try {
        const allowed = ["status", "venue", "matchDate"];
        const updates = {};

        for (const field of allowed) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        const updatedMatch = await Match.findByIdAndUpdate(
            req.params.id,
            { $set: updates },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedMatch) {
            return res.status(404).json({
                message: "Match not found"
            });
        }

        res.json(updatedMatch);

    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
});

// GET - Replay missed ball events
router.get("/:id/balls", async (req, res) => {
    try {
        const after = Number(req.query.since ?? req.query.after ?? 0);

        if (!Number.isSafeInteger(after) || after < 0) {
            return res.status(400).json({
                message: "Invalid sequence number"
            });
        }

        const match = await Match.findById(req.params.id);

        if (!match) {
            return res.status(404).json({
                message: "Match not found"
            });
        }

        const balls = match.balls
            .filter(ball => ball.sequence > after)
            .sort((a, b) => a.sequence - b.sequence)
            .map(ball => ({ ...ball.toObject(), seq: ball.sequence }));

        res.json({
            matchId: match._id,
            lastSequence: match.lastSequence,
            balls
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to retrieve ball events"
        });
    }
});

// POST - Add ball event (Admin only)
async function addBall(req, res) {
    try {
        const {
            innings,
            runs,
            wicket = false,
            legalBall = true
        } = req.body;

        if (
            ![1, 2].includes(innings) ||
            !Number.isInteger(runs) ||
            runs < 0 ||
            runs > 7 ||
            typeof wicket !== "boolean" ||
            typeof legalBall !== "boolean"
        ) {
            return res.status(400).json({
                message: "Invalid ball data"
            });
        }

        const match = await Match.findById(req.params.id);

        if (!match) {
            return res.status(404).json({
                message: "Match not found"
            });
        }

        const scoreField = innings === 1
            ? "score1"
            : "score2";

        const oversField = innings === 1
            ? "overs1"
            : "overs2";

        let [totalRuns, wickets] = match[scoreField]
            .split("/").map(Number);

        let [overs, balls] = match[oversField]
            .split(".").map(Number);

        if (
            ![totalRuns, wickets, overs, balls]
                .every(Number.isSafeInteger) ||
            totalRuns < 0 ||
            wickets < 0 ||
            overs < 0 ||
            balls < 0 ||
            balls > 5
        ) {
            return res.status(400).json({
                message: "Invalid existing score"
            });
        }

        if (wickets >= 10 || overs >= 20) {
            return res.status(400).json({
                message: "Innings already completed"
            });
        }

        totalRuns += runs;

        if (wicket) {
            wickets++;
        }

        if (legalBall) {
            balls++;

            if (balls === 6) {
                overs++;
                balls = 0;
            }
        }

        const previousSequence = match.lastSequence || 0;

        const event = {
            sequence: previousSequence + 1,
            innings,
            over: `${overs}.${balls}`,
            runs,
            wicket,
            legalBall,
            commentary: generateCommentary(
    match,
    {
        innings,
        runs,
        wicket,
        legalBall,
        over: `${overs}.${balls}`
    },
    totalRuns,
    wickets
),
            timestamp: new Date()
        };

        const updatedMatch = await Match.findOneAndUpdate(
            {
                _id: match._id,
                $or: [
                    { lastSequence: previousSequence },
                    { lastSequence: { $exists: false } }
                ]
            },
            {
                $set: {
                    [scoreField]: `${totalRuns}/${wickets}`,
                    [oversField]: `${overs}.${balls}`,
                    lastSequence: event.sequence
                },
                $push: {
                    balls: event
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedMatch) {
            return res.status(409).json({
                message: "Concurrent update. Please retry."
            });
        }
// Automatically lock and score predictions
try {
    await processPredictions(updatedMatch, event);
} catch (predictionError) {
    console.error(
        "Prediction processing failed:",
        predictionError.message
    );
}
        // Broadcast live ball update
        const broadcastEvent = req.app.get("broadcastEvent");

if (broadcastEvent) {
    broadcastEvent({
        type: "ball",
        matchId: updatedMatch.venue === "Krikbuzz Automatic Demo"
            ? "demo"
            : updatedMatch._id.toString(),
        seq: event.sequence,
        ball: {
            ...event,
            seq: event.sequence
        }
    });
}
        const io = req.app.get("io");

        if (io) {
            io.emit("ballUpdate", {
                matchId: updatedMatch._id.toString(),
                ball: event,
                match: updatedMatch
            });
        }

        res.status(201).json({
            message: "Ball added successfully",
            ball: event,
            match: updatedMatch
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to add ball event"
        });
    }
}

router.post("/:id/balls", authenticate, adminOnly, addBall);
router.post("/:id/ask", async (req, res) => {
    try {
        const { question } = req.body;

        if (typeof question !== "string" ||
            !question.trim() ||
            question.length > 500) {
            return res.status(400).json({
                message: "Invalid question"
            });
        }

        const match = await Match.findById(req.params.id);

        if (!match) {
            return res.status(404).json({
                message: "Match not found"
            });
        }

        const q = question.toLowerCase();
        let answer;

        if (q.includes("last ball")) {
            const ball = match.balls[match.balls.length - 1];

            answer = ball
                ? ball.commentary
                : "No balls have been played yet.";

        } else if (q.includes("target")) {
            answer = Number(match.overs1) >= 20 ||
                Number(match.score1.split("/")[1]) >= 10
                ? `Target: ${Number(match.score1.split("/")[0]) + 1} runs.`
                : "The first innings is still in progress.";

        } else if (q.includes("score") ||
                   q.includes("over") ||
                   q.includes("wicket")) {

            answer = `${match.team1}: ${match.score1} in ${match.overs1} overs. ${match.team2}: ${match.score2} in ${match.overs2} overs.`;

        } else {
            answer = "I can answer questions about the current score, overs, wickets, target and last ball.";
        }

        res.json({ answer });

    } catch (error) {
        res.status(500).json({
            message: "Unable to answer question"
        });
    }
});
router.post(
    "/:id/simulate",
    authenticate,
    adminOnly,
    async (req, res) => {
        try {
            const match = await Match.findById(req.params.id);

            if (!match || match.status !== "Live") {
                return res.status(400).json({
                    message: "No live match available"
                });
            }

            const firstDone =
                Number(match.overs1) >= 20 ||
                Number(match.score1.split("/")[1]) >= 10;

            const innings = firstDone ? 2 : 1;
            const options = [0, 1, 2, 3, 4, 6];
            const wicket = Math.random() < 0.05;

            req.body = {
                innings,
                runs: wicket ? 0 : options[
                    Math.floor(Math.random() * options.length)
                ],
                wicket,
                legalBall: true
            };

            return await addBall(req, res);

        } catch (error) {
            return res.status(500).json({
                message: "Simulation failed"
            });
        }
    }
);
module.exports = router;
module.exports.addBall = addBall;


