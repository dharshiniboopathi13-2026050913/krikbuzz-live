const test = require("node:test");
const assert = require("node:assert/strict");

const BASE_URL =
    process.env.TEST_URL || "http://localhost:5000";

test("GET matches returns an array", async () => {
    const response = await fetch(`${BASE_URL}/api/matches`);
    const data = await response.json();

    assert.equal(response.status, 200);
    assert.ok(Array.isArray(data));
});

test("Match contains required fields", async () => {
    const response = await fetch(`${BASE_URL}/api/matches`);
    const matches = await response.json();

    assert.equal(response.status, 200);
    assert.ok(matches.length > 0);

    const match = matches[0];

    for (const field of [
        "_id", "team1", "team2",
        "score1", "score2", "status"
    ]) {
        assert.ok(field in match);
    }
});

test("GET individual match", async () => {
    const response = await fetch(`${BASE_URL}/api/matches`);
    const matches = await response.json();

    assert.ok(matches.length > 0);

    const result = await fetch(
        `${BASE_URL}/api/matches/${matches[0]._id}`
    );

    const match = await result.json();

    assert.equal(result.status, 200);
    assert.equal(match._id, matches[0]._id);
});

test("Reject unauthorized match creation", async () => {
    const response = await fetch(`${BASE_URL}/api/matches`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            team1: "Test Team A",
            team2: "Test Team B"
        })
    });

    assert.equal(response.status, 401);
});

test("Reject unauthorized ball submission", async () => {
    const response = await fetch(`${BASE_URL}/api/matches`);
    const matches = await response.json();

    assert.ok(matches.length > 0);

    const result = await fetch(
        `${BASE_URL}/api/matches/${matches[0]._id}/balls`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                innings: 1,
                runs: 4,
                wicket: false,
                legalBall: true
            })
        }
    );

    assert.equal(result.status, 401);
});

test("Ball replay returns ordered sequences", async () => {
    const response = await fetch(`${BASE_URL}/api/matches`);
    const matches = await response.json();

    assert.ok(matches.length > 0);

    const result = await fetch(
        `${BASE_URL}/api/matches/${matches[0]._id}/balls?after=0`
    );

    const data = await result.json();

    assert.equal(result.status, 200);
    assert.ok(Array.isArray(data.balls));

    for (let i = 1; i < data.balls.length; i++) {
        assert.ok(
            data.balls[i].sequence >
            data.balls[i - 1].sequence
        );
    }
});

test("Reject invalid replay sequence", async () => {
    const response = await fetch(`${BASE_URL}/api/matches`);
    const matches = await response.json();

    assert.ok(matches.length > 0);

    const result = await fetch(
        `${BASE_URL}/api/matches/${matches[0]._id}/balls?after=-1`
    );

    assert.equal(result.status, 400);
});

test("Reject invalid login", async () => {
    const response = await fetch(`${BASE_URL}/api/auth/login`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            email: "nonexistent@example.com",
            password: "InvalidPassword123"
        })
    });

    assert.equal(response.status, 401);
});