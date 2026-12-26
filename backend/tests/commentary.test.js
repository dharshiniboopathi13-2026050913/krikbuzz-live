const test = require("node:test");
const assert = require("node:assert/strict");

const {
    generateCommentary
} = require("../services/commentaryService");

const match = {
    team1: "India",
    team2: "England"
};

function event(runs, wicket = false, legalBall = true, innings = 1) {
    return {
        innings,
        runs,
        wicket,
        legalBall,
        over: "0.1"
    };
}

test("Four runs commentary", () => {
    const result = generateCommentary(
        match, event(4), 4, 0
    );

    assert.match(result, /Four runs/);
    assert.match(result, /India: 4\/0/);
});

test("Six runs commentary", () => {
    const result = generateCommentary(
        match, event(6), 6, 0
    );

    assert.match(result, /Six runs/);
    assert.match(result, /India: 6\/0/);
});

test("Wicket commentary", () => {
    const result = generateCommentary(
        match, event(0, true), 12, 1
    );

    assert.match(result, /Wicket!/);
    assert.match(result, /India: 12\/1/);
});

test("Dot ball commentary", () => {
    const result = generateCommentary(
        match, event(0), 12, 0
    );

    assert.match(result, /Dot ball/);
});

test("Extra delivery commentary", () => {
    const result = generateCommentary(
        match, event(1, false, false), 13, 0
    );

    assert.match(result, /Extra delivery/);
});

test("Second innings team selection", () => {
    const result = generateCommentary(
        match, event(2, false, true, 2), 2, 0
    );

    assert.match(result, /England: 2\/0/);
});

test("Correct overs in commentary", () => {
    const result = generateCommentary(
        match, event(1), 15, 0
    );

    assert.match(result, /Overs: 0\.1/);
});