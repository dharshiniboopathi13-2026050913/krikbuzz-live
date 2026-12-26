
function generateCommentary(match, event, totalRuns, wickets) {
    const team = event.innings === 1
        ? match.team1
        : match.team2;

    let description;

    if (event.wicket) {
        description = `Wicket! ${team} loses a wicket.`;

        if (event.runs > 0) {
            description += ` ${event.runs} run(s) added.`;
        }
    } else if (!event.legalBall) {
        description = `Extra delivery! ${event.runs} run(s) added.`;
    } else if (event.runs === 6) {
        description = `Six runs! A big scoring delivery for ${team}.`;
    } else if (event.runs === 4) {
        description = `Four runs added to ${team}'s total!`;
    } else if (event.runs === 0) {
        description = "Dot ball! No runs scored.";
    } else {
        description = `${event.runs} run(s) added for ${team}.`;
    }

    const score = `${team}: ${totalRuns}/${wickets}`;
    const over = `Overs: ${event.over}`;

    return `${description} ${score}. ${over}.`;
}

module.exports = { generateCommentary };
