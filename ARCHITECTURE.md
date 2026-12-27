# Krikbuzz Live – System Architecture

## 1. Architecture Overview

Krikbuzz Live follows a client-server architecture
with REST APIs, WebSocket communication and MongoDB
for persistent data storage.

```mermaid
flowchart TD
    A[React Frontend] <-->|REST API| B[Express Backend]
    A <-->|Socket.IO| B
    B --> C[Authentication and Authorization]
    B --> D[Match and Ball Processing]
    B --> E[Prediction Service]
    B --> F[AI Moderation Service]
    B --> G[Commentary Service]
    B <--> H[(MongoDB Atlas)]
    F --> I[Toxic-BERT Model]
```

## 2. Frontend

The React frontend provides:

- Match scorecards
- Live ball-by-ball commentary
- Registration and login
- Predictions and leaderboard
- Fan chat
- Database-grounded match assistant

Socket.IO receives real-time match and chat events.

## 3. Backend

The Node.js and Express backend handles:

- REST API requests
- JWT authentication
- Role-based authorization
- Match and ball processing
- Prediction validation and scoring
- Chat moderation
- Socket.IO event broadcasting

Only authorized administrators can create matches
and submit ball updates.

## 4. Database Design

MongoDB Atlas stores four main entities:

### User
- Name
- Email
- Hashed password
- Role

### Match
- Teams
- Scores
- Overs
- Match status
- Ball events
- Latest sequence number

### Prediction
- User reference
- Match reference
- Innings and over
- Predicted runs
- Actual runs
- Points and status

### ChatMessage
- Match reference
- User reference
- Message
- Moderation status
- Timestamp

## 5. Real-Time Ball Processing

1. An administrator submits a ball event.
2. The backend validates authentication and input.
3. The backend updates the score and sequence.
4. MongoDB stores the updated match.
5. Eligible predictions are processed.
6. Socket.IO broadcasts the updated match.
7. Connected clients update their scorecards.

Sequence checks help prevent conflicting ball updates.

## 6. Reconnection and Replay

Each ball has a sequence number.

When a client reconnects, missed events can be
retrieved using:

GET /api/matches/:id/balls?after=lastSequence

This allows clients to recover missed updates.

## 7. Prediction Architecture

Predictions are associated with a user, match,
innings and over.

The backend validates prediction eligibility,
prevents duplicate submissions and calculates
points when the relevant over is completed.

The leaderboard aggregates scored predictions.

## 8. AI Architecture

### AI Chat Moderation

Messages pass through keyword filtering and
the Xenova/toxic-bert classification model.

Messages with toxicity scores of 0.7 or above
are rejected.

If the moderation service fails, the message
is rejected rather than published unchecked.

### Commentary

Commentary is generated using deterministic rules
based on recorded runs, wickets and overs.

### Match Assistant

The assistant answers supported questions using
available match data and rule-based logic.

Commentary and question answering do not use
a generative language model.

## 9. Security Architecture

- bcrypt password hashing
- JWT-based authentication
- Server-side role verification
- Input validation
- Chat rate limiting
- Environment-based secret management
- AI content moderation

## 10. Deployment Architecture

Frontend: Render Static Site

Backend: Render Web Service

Database: MongoDB Atlas

Version control: GitHub

Frontend and backend are deployed separately.

## 11. Performance Testing

Local automated tests:
- Total: 21
- Passed: 21
- Failed: 0

Local Socket.IO load test:
- Concurrent clients: 50
- Maximum observed latency: 121 ms

Production Socket.IO load tests:
- Concurrent clients: 50
- Tested ball events: 2
- Successful deliveries: 100/100
- Maximum observed latency: 217 ms
- Required latency: within 1000 ms

Reconnection testing demonstrated recovery
of a missed ball update.

## 12. Scaling to 100,000 Fans

A single backend instance would face limitations
in connection capacity, CPU, memory and network
bandwidth.

Proposed improvements:

- Horizontal backend scaling
- Redis Socket.IO adapter
- Load balancers
- Database indexing
- Distributed rate limiting
- Background AI moderation workers
- Message queues
- External event storage

These are proposed improvements, not currently
implemented features.

## 13. Current Limitations

- Administrator-controlled demo cricket data
- Simplified T20 scoring rules
- Rule-based commentary and match assistant
- Single-instance backend deployment
- Render free-tier resource limitations
- Limited production load-test sample size
## Automatic Demo and Real-Time Architecture

MongoDB -> Automatic Simulator -> Ball Processing
                               -> Prediction Scoring
                               -> Socket.IO -> React Frontend
                               -> Native WebSocket -> API Clients

### Data Model Updates

- Match: cycle, lastSequence, scores, overs and ball history.
- Ball: cycle, sequence, innings, runs, wicket and commentary.
- Prediction: user, match, cycle, innings, targetOver, bucket and points.
- Cycle-aware unique index prevents duplicate predictions.

### Design Trade-offs

- The simulator runs inside a single backend process.
- Sequence numbers are preserved across match resets.
- Native WebSocket supports match subscriptions and replay.
- Long-running ball storage needs a separate event collection.
- Generative LLM integration remains future work.
- Distributed simulation and Redis scaling remain future work.

