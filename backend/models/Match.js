
const mongoose = require("mongoose");

const matchSchema = new mongoose.Schema({

    team1: {
        type: String,
        required: true
    },

    team2: {
        type: String,
        required: true
    },

    score1: {
        type: String,
        default: "0/0"
    },

    score2: {
        type: String,
        default: "0/0"
    },

    overs1: {
        type: String,
        default: "0.0"
    },

    overs2: {
        type: String,
        default: "0.0"
    },

    status: {
        type: String,
        default: "Upcoming"
    },

    venue: {
        type: String
    },

    matchDate: {
        type: Date
    }

}, { timestamps: true });

module.exports = mongoose.model("Match", matchSchema);
