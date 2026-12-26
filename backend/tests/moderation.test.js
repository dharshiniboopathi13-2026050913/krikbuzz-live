const test = require("node:test");
const assert = require("node:assert/strict");

const {
    moderateMessage
} = require("../services/moderationService");

test("Reject invalid message", async () => {
    const result = await moderateMessage(123);

    assert.equal(result.allowed, false);
    assert.equal(result.reason, "Invalid message");
});

test("Reject empty message", async () => {
    const result = await moderateMessage("   ");

    assert.equal(result.allowed, false);
});

test("Reject message exceeding 300 characters", async () => {
    const result = await moderateMessage("a".repeat(301));

    assert.equal(result.allowed, false);
});

test("Reject blocked words", async () => {
    const result = await moderateMessage("You are stupid");

    assert.equal(result.allowed, false);
    assert.equal(
        result.reason,
        "Inappropriate language detected"
    );
});

test("AI approves positive cricket message", async () => {
    const result = await moderateMessage(
        "India is playing brilliantly!"
    );

    assert.equal(result.allowed, true);
    assert.equal(
        result.reason,
        "AI moderation approved"
    );
});

test("AI detects toxic message", async () => {
    const result = await moderateMessage(
        "You are a worthless loser."
    );

    assert.equal(result.allowed, false);
    assert.equal(
        result.reason,
        "AI detected inappropriate content"
    );
});