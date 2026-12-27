const Match = require("../models/Match");
const { addBall } = require("../routes/matchRoutes");

function startSimulator(app, matchId) {
    let busy = false;

    setInterval(async () => {
        if (busy) return;
        busy = true;

        try {
            const match = await Match.findById(matchId);

            if (!match || match.status !== "Live") return;

            const finished = (score, overs) =>
                Number(score.split("/")[1]) >= 10 ||
                Number(overs) >= 20;

            const firstDone = finished(
                match.score1, match.overs1
            );

            const secondDone = finished(
                match.score2, match.overs2
            );

            if (firstDone && secondDone) {
                await Match.updateOne(
                    {
                        _id: matchId,
                        lastSequence: match.lastSequence
                    },
                    {
                        $set: {
                            score1: "0/0",
                            score2: "0/0",
                            overs1: "0.0",
                            overs2: "0.0"
                        }
                    }
                );

                return;
            }

            const innings = firstDone ? 2 : 1;
            const wicket = Math.random() < 0.05;
            const options = [0, 1, 1, 2, 3, 4, 6];

            const runs = wicket ? 0 :
                options[Math.floor(
                    Math.random() * options.length
                )];

            const req = {
                app,
                params: { id: matchId },
                body: {
                    innings,
                    runs,
                    wicket,
                    legalBall: true
                }
            };

            const res = {
                status(code) {
                    this.statusCode = code;
                    return this;
                },
                json(data) {
                    if (this.statusCode >= 400) {
                        console.error(data.message);
                    }
                    return this;
                }
            };

            await addBall(req, res);

        } catch (error) {
            console.error("Simulator:", error.message);
        } finally {
            busy = false;
        }

    }, 3000);

    console.log("Automatic simulator started");
}

module.exports = { startSimulator };