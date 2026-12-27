const express = require("express");
const mongoose = require("mongoose");

const ChatMessage = require("../models/ChatMessage");
const Match = require("../models/Match");

const {
    authenticate
} = require("../middleware/authMiddleware");

const {
    moderateMessage
} = require("../services/moderationService");

const router = express.Router();
router.param("matchId", async (req, res, next, id) => {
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

            req.params.matchId = match._id.toString();
        }

        next();
    } catch (error) {
        next(error);
    }
});

// Rate limiting: 5 messages per 10 seconds
const rateLimits = new Map();

function chatRateLimit(req, res, next) {
    const userId = req.user._id.toString();
    const now = Date.now();

    const timestamps = (
        rateLimits.get(userId) || []
    ).filter(time => now - time < 10000);

    if (timestamps.length >= 5) {
        return res.status(429).json({
            message: "Too many messages. Please wait."
        });
    }

    timestamps.push(now);
    rateLimits.set(userId, timestamps);

    next();
}

// Remove expired rate-limit entries
const cleanupTimer = setInterval(() => {
    const now = Date.now();

    for (const [userId, timestamps] of rateLimits) {
        const active = timestamps.filter(
            time => now - time < 10000
        );

        if (active.length === 0) {
            rateLimits.delete(userId);
        } else {
            rateLimits.set(userId, active);
        }
    }
}, 10000);

cleanupTimer.unref();

// Get recent chat messages
router.get("/:matchId", async (req, res) => {
    try {
        const { matchId } = req.params;

        if (!mongoose.isValidObjectId(matchId)) {
            return res.status(400).json({
                message: "Invalid match ID"
            });
        }

        const messages = await ChatMessage.find({
            match: matchId,
            moderationStatus: "Approved"
        })
            .sort({ createdAt: -1 })
            .limit(100);

        res.json(messages.reverse());

    } catch (error) {
        res.status(500).json({
            message: "Unable to retrieve messages"
        });
    }
});

// Send a chat message
router.post(["/", "/:matchId/chat"],
    authenticate,
    chatRateLimit,
    async (req, res) => {
        try {
            const matchId = req.params.matchId || req.body.matchId;
            const message = req.body.text ?? req.body.message;

            if (!mongoose.isValidObjectId(matchId)) {
                return res.status(400).json({
                    message: "Invalid match ID"
                });
            }

            const match = await Match.findById(matchId);

            if (!match) {
                return res.status(404).json({
                    message: "Match not found"
                });
            }

            
            const moderation = await moderateMessage(message);

            if (!moderation.allowed) {
                return res.status(400).json({
                    message: moderation.reason
                });
            }

            const chat = await ChatMessage.create({
                match: matchId,
                user: req.user._id,
                name: req.user.name,
                message: message.trim(),
                moderationStatus: "Approved"
            });

            // Broadcast through Socket.IO
            const io = req.app.get("io");

            if (io) {
                io.emit("chatMessage", chat);
            }

            res.status(201).json({
                message: "Message sent successfully",
                chat
            });

        } catch (error) {
            res.status(500).json({
                message: "Unable to send message"
            });
        }
    }
);

module.exports = router;

