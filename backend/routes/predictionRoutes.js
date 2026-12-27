
const express = require("express");
const mongoose = require("mongoose");

const Prediction = require("../models/Prediction");
const Match = require("../models/Match");

const {
    authenticate
} = require("../middleware/authMiddleware");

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

// Submit prediction
router.post(["/", "/:matchId/predictions"], authenticate, async (req, res) => {
    try {
        const matchId = req.params.matchId || req.body.matchId;
        const { innings, bucket, over } = req.body;

        const buckets = { "0-5": 3, "6-10": 8, "11+": 11 };
        const predictedRuns = bucket == null
            ? req.body.predictedRuns
            : buckets[bucket];

        if (req.params.matchId &&
            (!Object.hasOwn(buckets, bucket) || !Number.isInteger(over))) {
            return res.status(400).json({
                message: "Invalid bucket or over"
            });
        }

        if (
            !mongoose.isValidObjectId(matchId) ||
            ![1, 2].includes(innings) ||
            !Number.isSafeInteger(predictedRuns) ||
            predictedRuns < 0
        ) {
            return res.status(400).json({
                message: "Invalid prediction data"
            });
        }

        const match = await Match.findById(matchId);

        if (!match) {
            return res.status(404).json({
                message: "Match not found"
            });
        }

        if (match.status !== "Live") {
            return res.status(400).json({
                message: "Match is not live"
            });
        }

        const oversField =
            innings === 1 ? "overs1" : "overs2";

        const scoreField =
            innings === 1 ? "score1" : "score2";

        const [completedOvers, balls] =
            match[oversField].split(".").map(Number);

        const wickets = Number(
            match[scoreField].split("/")[1]
        );

        const targetOver =
            completedOvers + (balls === 0 ? 1 : 2);

        if (targetOver > 20 || wickets >= 10) {
            return res.status(400).json({
                message: "No upcoming over available"
            });
        }

        if (over != null && over !== targetOver) {
            return res.status(400).json({
                message: "Prediction over is not available"
            });
        }

        await Prediction.init();

        const prediction = await Prediction.create({
            user: req.user._id,
            match: match._id,
cycle: match.cycle || 1,
innings,
            targetOver,
            predictedRuns,
            bucket: bucket ?? null,
            status: "Pending"
        });

        res.status(201).json({
            message: "Prediction submitted successfully",
            prediction
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "You already predicted this over"
            });
        }

        res.status(500).json({
            message: "Unable to submit prediction"
        });
    }
});

// Get logged-in user's predictions
router.get("/my", authenticate, async (req, res) => {
    try {
        const predictions = await Prediction.find({
            user: req.user._id
        }).sort({ createdAt: -1 });

        res.json(predictions);

    } catch (error) {
        res.status(500).json({
            message: "Unable to retrieve predictions"
        });
    }
});

// Get match leaderboard
router.get(["/leaderboard/:matchId", "/:matchId/leaderboard"], async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.matchId)) {
            return res.status(400).json({
                message: "Invalid match ID"
            });
        }

        const leaderboard = await Prediction.aggregate([
            {
                $match: {
                    match: new mongoose.Types.ObjectId(
                        req.params.matchId
                    ),
                    status: "Scored"
                }
            },
            {
                $group: {
                    _id: "$user",
                    totalPoints: { $sum: "$points" },
                    predictions: { $sum: 1 },
                    correctPredictions: {
                        $sum: {
                            $cond: [
                                {
                                    $eq: [
                                        "$predictedRuns",
                                        "$actualRuns"
                                    ]
                                },
                                1,
                                0
                            ]
                        }
                    }
                }
            },
            {
                $sort: {
                    totalPoints: -1,
                    correctPredictions: -1,
                    _id: 1
                }
            },
            {
                $limit: 100
            },
            {
                $lookup: {
                    from: "users",
                    localField: "_id",
                    foreignField: "_id",
                    as: "user"
                }
            },
            {
                $unwind: "$user"
            },
            {
                $project: {
                    _id: 0,
                    userId: "$_id",
                    name: {
                        $ifNull: [
                            "$user.name",
                            "Cricket Fan"
                        ]
                    },
                    totalPoints: 1,
                    predictions: 1,
                    correctPredictions: 1
                }
            }
        ]);

        res.json(
            leaderboard.map((item, index) => ({
                rank: index + 1,
                ...item
            }))
        );

    } catch (error) {
        res.status(500).json({
            message: "Unable to retrieve leaderboard"
        });
    }
});

module.exports = router;


