
const blockedWords = [
    "idiot",
    "stupid",
    "moron",
    "fuck",
    "shit",
    "bitch"
];

let classifierPromise;

function getClassifier() {
    if (!classifierPromise) {
        classifierPromise = import("@huggingface/transformers")
            .then(({ pipeline }) =>
                pipeline(
                    "text-classification",
                    "Xenova/toxic-bert",
                    { dtype: "q8" }
                )
            )
            .catch(error => {
                classifierPromise = null;
                throw error;
            });
    }

    return classifierPromise;
}

async function moderateMessage(message) {
    if (typeof message !== "string") {
        return {
            allowed: false,
            reason: "Invalid message"
        };
    }

    const cleaned = message.trim();

    if (!cleaned || cleaned.length > 300) {
        return {
            allowed: false,
            reason: "Message must contain 1 to 300 characters"
        };
    }

    const words = cleaned.toLowerCase().match(/\p{L}+/gu) || [];

    if (words.some(word => blockedWords.includes(word))) {
        return {
            allowed: false,
            reason: "Inappropriate language detected"
        };
    }

    try {
        const classifier = await getClassifier();

        const results = await classifier(cleaned, {
            top_k: null
        });

        const flagged = results.find(
            result => result.score >= 0.7
        );

        if (flagged) {
            return {
                allowed: false,
                reason: "AI detected inappropriate content"
            };
        }

        return {
            allowed: true,
            reason: "AI moderation approved"
        };

    } catch (error) {
        console.error("AI moderation error:", error.message);

        return {
            allowed: false,
            reason: "Moderation temporarily unavailable. Please try again."
        };
    }
}

module.exports = { moderateMessage };
