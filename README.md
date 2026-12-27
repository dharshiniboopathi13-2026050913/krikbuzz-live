# Krikbuzz Live – A Live Cricket Match Centre with AI

## Project Overview

Krikbuzz Live is a full-stack cricket match centre
that provides real-time score updates, ball-by-ball
commentary, match predictions, leaderboards, fan chat
and AI-powered content moderation.

## Live Application

Frontend:
https://krikbuzz-live-6imk.onrender.com

Backend:
https://krikbuzz-live-backend-hnnf.onrender.com

## Features

- Secure user registration and login
- JWT-based authentication
- Role-based access control
- Admin-controlled match and ball updates
- Real-time score updates using Socket.IO
- Sequenced ball-by-ball events
- Missed ball replay support
- Automated match commentary
- Over-based predictions
- Prediction locking and scoring
- Fan leaderboard
- Real-time fan chat
- Chat rate limiting
- Toxic-BERT AI content moderation
- Database-grounded rule-based match assistant

## Technology Stack

### Frontend
- React.js
- Vite
- JavaScript
- CSS
- Socket.IO Client
- Lucide React

### Backend
- Node.js
- Express.js
- Socket.IO
- Mongoose
- JWT
- bcrypt

### Database
- MongoDB Atlas

### Artificial Intelligence
- Hugging Face Transformers.js
- Xenova/toxic-bert
- Rule-based grounded commentary
- Rule-based match question answering

### Deployment
- Render
- GitHub

## System Architecture

React Frontend
       |
REST API and Socket.IO
       |
Node.js + Express Backend
       |
MongoDB Atlas

The backend handles authentication, match updates,
prediction scoring, moderation and event broadcasting.

## Installation and Setup

### Backend

Open a terminal inside the backend folder.

```bash
npm install
node server.js
```

Create a backend .env file containing:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_jwt_secret
```

Never commit actual credentials to GitHub.

### Frontend

Open a separate terminal inside the frontend folder.

```bash
npm install
npm run dev
```

Configure VITE_API_URL to point to the backend.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/auth/register | Register user |
| POST | /api/auth/login | Login user |
| GET | /api/matches | Retrieve matches |
| GET | /api/matches/:id | Retrieve match |
| POST | /api/matches | Create match |
| PUT | /api/matches/:id | Update match |
| POST | /api/matches/:id/balls | Add ball |
| GET | /api/matches/:id/balls | Replay balls |
| POST | /api/predictions | Submit prediction |
| GET | /api/predictions/my | User predictions |
| GET | /api/predictions/leaderboard/:matchId | Leaderboard |
| GET | /api/chat/:matchId | Retrieve chat |
| POST | /api/chat | Send message |

## Real-Time Communication

Socket.IO broadcasts match updates and chat messages.

Each ball event has a sequence number. Clients can
request missed events using the replay endpoint
and their last received sequence number.

## Prediction System

Authenticated users can predict runs for an
eligible upcoming over.

Predictions are locked once the relevant over begins.
Duplicate predictions are prevented.

Points are calculated after the over is completed,
and the leaderboard displays ranked users.

## AI Moderation

The application combines keyword filtering with
the Toxic-BERT text classification model.

Messages are checked for inappropriate content
before being stored and broadcast.

The system rejects messages when moderation is
temporarily unavailable.

## Grounded Commentary and Match Assistant

Commentary is generated using recorded ball events,
runs, wickets and overs.

The match assistant uses available match data
and rule-based responses rather than inventing
unsupported cricket statistics.

## Security

- Password hashing using bcrypt
- JWT authentication
- Server-side role verification
- Input validation
- Chat rate limiting
- Environment variables for credentials
- AI-based chat moderation

## Testing

Run the following command inside the backend folder
while the backend server is running:

```bash
node --test tests/commentary.test.js tests/moderation.test.js tests/api.test.js
```

### Local Automated Test Results

| Category | Passed |
|---|---|
| Commentary tests | 7/7 |
| Moderation tests | 6/6 |
| API contract tests | 8/8 |
| Total | 21/21 |

- Total tests: 21
- Passed: 21
- Failed: 0
- Pass rate: 100%
- Execution time: approximately 1.89 seconds

## Local Performance Testing

A Socket.IO load test was conducted with
50 simultaneous clients.

- Connected clients: 50
- Clients receiving tested ball event: 50/50
- Maximum observed latency: 121 ms
- Required latency threshold: 1000 ms
- Local test result: PASS

Production performance must be verified separately.

## Scalability

For larger traffic volumes, the application could
be extended using:

- Redis Socket.IO adapter
- Horizontal backend scaling
- Load balancing
- Database indexing
- Distributed rate limiting
- Background AI moderation workers
- Message queues

## Current Limitations

- Match data is administrator-controlled demo data.
- Commentary and match answers are rule-based.
- The score model uses simplified T20 rules.
- Production load testing was completed for two ball events with 50 concurrent clients.

## Developer

Dharshini B

## Competition

AccioJob India AI Open – Round 2

Full Stack Developer Challenge
## Live Deployment

- Frontend: https://krikbuzz-live-6imk.onrender.com
- Backend: https://krikbuzz-live-backend-hnnf.onrender.com

## Production Performance Testing

| Test | Result |
|---|---|
| Concurrent clients | 50 |
| Ball sequence 5 | 50/50 received |
| Maximum latency | 158 ms |
| Ball sequence 6 | 50/50 received |
| Maximum latency | 217 ms |
| Required latency | Within 1000 ms |
| Reconnection recovery | Passed |

Both tested production ball events reached all
50 connected clients within one second.

## Feature Status

| Feature | Status |
|---|---|
| Authentication and authorization | Implemented |
| Live scorecard | Implemented |
| Ball-by-ball updates | Implemented |
| Socket.IO communication | Implemented |
| Reconnection and replay | Implemented |
| Predictions and leaderboard | Implemented |
| Fan chat and rate limiting | Implemented |
| AI toxicity moderation | Implemented |
| Grounded commentary | Rule-based |
| Match assistant | Rule-based |
| Production deployment | Completed |
| External cricket data integration | Not implemented |

## AI Usage Log

- ChatGPT assisted with project planning, code
  generation, debugging, testing and documentation.
- Hugging Face Xenova/toxic-bert is used for
  AI-powered chat moderation.
- Commentary and match answers use deterministic
  rules based on available match data.

## Architecture Documentation

See [ARCHITECTURE.md](ARCHITECTURE.md) for system
design, data models, deployment and scaling trade-offs.

## Environment Configuration

Use backend/.env.example as the configuration
template. Supply your own environment secrets.

Never commit actual environment credentials.

## Demo Test Account

Evaluators can use the following public demo account:

- Email: demo@krikbuzz.example
- Password: KrikbuzzDemo2026!
- Role: Fan

The account provides access to predictions and
fan chat without administrator privileges.

New users can also register their own fan account.
## Final Implementation Update

- Automatic demo match available through /api/matches/demo.
- Simulated ball generation approximately every three seconds.
- Native WebSocket support at /ws with match subscriptions and sequence-based replay.
- REST ball replay using the since parameter.
- Cycle-aware prediction storage and scoring logic.
- Admin-protected simulation endpoint.
- Database-grounded Ask Match API.

## Verification

- Existing automated tests: 21 passed, 0 failed.
- Frontend production build successful.
- Automatic scoreboard updates verified locally.
- Native WebSocket delivery and REST replay verified locally.

## Known Limitations

- Commentary and Ask Match use rule-based logic.
- Chat moderation uses a pretrained toxicity classification model.
- Full generative LLM integration is not implemented.
- Prediction scoring across complete match cycles requires further testing.
- Embedded ball history requires a scalable storage strategy for long-running operation.

## AI Assistance

ChatGPT assisted with implementation guidance, debugging,
testing commands and documentation.

