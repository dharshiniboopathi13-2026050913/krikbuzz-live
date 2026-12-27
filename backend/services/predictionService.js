
const Prediction = require("../models/Prediction");

// Calculate prediction points
function calculatePoints(predictedRuns, actualRuns) {
    const difference = Math.abs(
        predictedRuns - actualRuns
    );

    if (difference === 0) return 10;
    if (difference === 1) return 5;
    if (difference === 2) return 2;

    return 0;
}

// Lock and score predictions
async function processPredictions(match, event) {
    const innings = event.innings;
    const cycle = match.cycle || 1;                  

    const [completedOvers, balls] =
        event.over.split(".").map(Number);

    const currentOver =
        balls === 0 && event.legalBall
            ? completedOvers
            : completedOvers + 1;

    // Lock predictions when the over starts
    await Prediction.updateMany(
        {
            match: match._id,
cycle,
innings,
            targetOver: { $lte: currentOver },
            status: "Pending"
        },
        {
            $set: {
                status: "Locked",
                lockedAt: new Date()
            }
        }
    );

    // Score predictions only after an over finishes
    if (balls !== 0 || !event.legalBall) {
        return;
    }

    const overEvents = match.balls.filter(ball => {
        if (
    ball.innings !== innings ||
    (ball.cycle || 1) !== cycle
) return false;

        const [over, delivery] =
            ball.over.split(".").map(Number);

        return (
            over === completedOvers - 1 ||
            (
                over === completedOvers &&
                delivery === 0 &&
                ball.legalBall
            )
        );
    });

    const actualRuns = overEvents.reduce(
        (total, ball) => total + ball.runs,
        0
    );

    const predictions = await Prediction.find({
        match: match._id,
        innings,
        targetOver: completedOvers,
        status: "Locked"
    });

    for (const prediction of predictions) {
        await Prediction.updateOne(
            {
                _id: prediction._id,
                status: "Locked"
            },
            {
                $set: {
                    actualRuns,
                    points: prediction.bucket
                        ? (prediction.bucket === (actualRuns <= 5 ? "0-5" : actualRuns <= 10 ? "6-10" : "11+") ? 10 : 0)
                        : calculatePoints(
                        prediction.predictedRuns,
                        actualRuns
                    ),
                    status: "Scored",
                    scoredAt: new Date()
                }
            }
        );
    }
}

module.exports = {
    calculatePoints,
    processPredictions
};

