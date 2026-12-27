
const mongoose = require("mongoose");

const predictionSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        match: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Match",
            required: true
        },

        innings: {
            type: Number,
            enum: [1, 2],
            required: true
        },

        targetOver: {
            type: Number,
            required: true,
            min: 1,
            max: 20
        },

        predictedRuns: {
            type: Number,
            required: true,
            min: 0,
            validate: Number.isInteger
        },

        bucket: {
            type: String,
            enum: ["0-5", "6-10", "11+"],
            default: null
        },

        actualRuns: {
            type: Number,
            default: null
        },

        points: {
            type: Number,
            default: 0,
            min: 0
        },

        status: {
            type: String,
            enum: ["Pending", "Locked", "Scored"],
            default: "Pending"
        },

        lockedAt: {
            type: Date,
            default: null
        },

        scoredAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

// Prevent duplicate predictions for the same over
predictionSchema.index(
    {
        user: 1,
        match: 1,
        cycle: 1,
        innings: 1,
        targetOver: 1
    },
    {
        unique: true
    }
);

// Support leaderboard queries
predictionSchema.index({
    match: 1,
    status: 1,
    user: 1
});

module.exports = mongoose.model(
    "Prediction",
    predictionSchema
);

