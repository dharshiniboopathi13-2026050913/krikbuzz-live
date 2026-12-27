const mongoose = require("mongoose");

const ballSchema = new mongoose.Schema({
    sequence: {
        type: Number,
        required: true
    },
    cycle: {
        type: Number,
        default: 1
    },
    innings: {
        type: Number,
        enum: [1, 2],
        required: true
    },
    over: {
        type: String,
        required: true
    },
    runs: {
        type: Number,
        min: 0,
        required: true
    },
    wicket: {
        type: Boolean,
        default: false
    },
    legalBall: {
        type: Boolean,
        default: true
    },
    commentary: {
        type: String,
        default: ""
    },
    timestamp: {
        type: Date,
        default: Date.now
    }
}, { _id: false });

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
    },

    lastSequence: {
        type: Number,
        default: 0
    },
    cycle: {
    type: Number,
    default: 1
},

    balls: {
        type: [ballSchema],
        default: []
    }

}, { timestamps: true });

module.exports = mongoose.model("Match", matchSchema);