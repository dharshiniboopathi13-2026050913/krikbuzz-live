
const express = require("express");
const router = express.Router();

const Match = require("../models/Match");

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

// POST - Add a new match
router.post("/", async (req, res) => {
    try {
        const newMatch = new Match(req.body);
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

// PUT - Update match score
router.put("/:id", async (req, res) => {
    try {
        const updatedMatch = await Match.findByIdAndUpdate(
            req.params.id,
            req.body,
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

module.exports = router;
