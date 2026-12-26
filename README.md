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
- Production load testing is required after deployment.

## Developer

Dharshini B

## Competition

AccioJob India AI Open – Round 2

Full Stack Developer Challenge