
import { useState, useEffect } from "react";
import {
  Activity,
  Home,
  Trophy,
  MessageCircle,
  Bot,
  User,
  Radio,
  ChevronRight
} from "lucide-react";
import { io } from "socket.io-client";
import "./App.css";

function App() {
  const [activeTab, setActiveTab] = useState("Overview");
  const [prediction, setPrediction] = useState("");
  const [submittedPrediction, setSubmittedPrediction] = useState(null);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [match, setMatch] = useState(null);
  const [matchError, setMatchError] = useState("");
  const [loading, setLoading] = useState(true);
  const [socketConnected, setSocketConnected] = useState(false);

  const API_URL =
    import.meta.env.VITE_API_URL || "http://localhost:5000";

  // Fetch match data
  useEffect(() => {
    async function fetchMatch() {
      try {
        const response = await fetch(`${API_URL}/api/matches`);

        if (!response.ok) {
          throw new Error("Unable to fetch match");
        }

        const data = await response.json();

        setMatch(
          data.find((item) => item.status === "Live") ||
          data[0] ||
          null
        );

        setMatchError("");
      } catch (error) {
        console.error(error);
        setMatchError("Unable to load match data");
      } finally {
        setLoading(false);
      }
    }

    fetchMatch();

    const socket = io(API_URL);

    socket.on("connect", () => {
      setSocketConnected(true);
      fetchMatch();
    });

    socket.on("disconnect", () => {
      setSocketConnected(false);
    });

    socket.on("connect_error", () => {
      setSocketConnected(false);
    });

    socket.on("matchUpdated", fetchMatch);

    const interval = setInterval(fetchMatch, 5000);

    return () => {
      clearInterval(interval);
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [API_URL]);

  // Match statistics
  const team1 = match?.team1 || "—";
  const team2 = match?.team2 || "—";
  const score = match?.score1 || "0/0";
  const overs = match?.overs1 || "0.0";

  const runs = Number(score.split("/")[0]);
  const wickets = Number(score.split("/")[1]);

  const [completedOvers, extraBalls] =
    overs.split(".").map(Number);

  const ballsBowled =
    completedOvers * 6 + (extraBalls || 0);

  const target = match
    ? Number((match.score2 || "0/0").split("/")[0]) + 1
    : 0;

  const runsNeeded = Math.max(0, target - runs);
  const ballsRemaining = Math.max(0, 120 - ballsBowled);

  const runRate =
    ballsBowled > 0
      ? ((runs * 6) / ballsBowled).toFixed(2)
      : "0.00";

  const requiredRunRate =
    ballsRemaining > 0
      ? ((runsNeeded * 6) / ballsRemaining).toFixed(2)
      : "—";

  // Submit prediction
  function submitPrediction() {
    const value = Number(prediction);

    if (
      prediction.trim() === "" ||
      !Number.isInteger(value) ||
      value < 0
    ) {
      alert("Please enter a valid prediction");
      return;
    }

    if (submittedPrediction !== null) return;

    setSubmittedPrediction(value);
  }

  // Fan chat
  function sendMessage() {
    if (!message.trim()) return;

    setMessages((previous) => [
      ...previous,
      message.trim()
    ]);

    setMessage("");
  }

  // Match assistant
  function askMatch() {
    const q = question.toLowerCase().trim();

    if (!q) return;

    if (!match || matchError) {
      setAnswer("Match data is currently unavailable.");
      return;
    }

    if (q.includes("required run rate")) {
      setAnswer(
        `The required run rate is ${requiredRunRate}.`
      );
    } else if (q.includes("wicket")) {
      setAnswer(
        `${team1} has lost ${wickets} wickets.`
      );
    } else if (q.includes("target")) {
      setAnswer(
        `${team1}'s target is ${target} runs.`
      );
    } else if (q.includes("run rate")) {
      setAnswer(
        `The current run rate is ${runRate}.`
      );
    } else if (
      q.includes("need") ||
      q.includes("ball") ||
      q.includes("remaining")
    ) {
      setAnswer(
        `${team1} needs ${runsNeeded} runs from ${ballsRemaining} balls.`
      );
    } else if (q.includes("over")) {
      setAnswer(
        `${team1} has played ${overs} overs.`
      );
    } else if (q.includes("score")) {
      setAnswer(
        `${team1} is currently ${score}.`
      );
    } else if (q.includes("venue")) {
      setAnswer(
        `The match venue is ${match.venue || "unavailable"}.`
      );
    } else if (q.includes("status")) {
      setAnswer(
        `The match status is ${match.status}.`
      );
    } else {
      setAnswer(
        "I don't have enough match data to answer that question."
      );
    }
  }

  const inputStyle = {
    padding: "12px",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    width: "100%",
    boxSizing: "border-box",
    margin: "12px 0",
    background: "#ffffff",
    color: "#172033"
  };

  const buttonStyle = {
    background: "#155a96",
    color: "white",
    padding: "12px 20px",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer"
  };

  const headingStyle = {
    color: "#172033"
  };

  return (
    <div className="app">

      {/* Sidebar */}

      <aside className="sidebar">

        <h2 className="logo">🏏 Krikbuzz</h2>

        <p className="menu-title">MENU</p>

        {[
          { name: "Overview", icon: Home },
          { name: "Live Matches", icon: Activity },
          { name: "Predictions", icon: Trophy },
          { name: "Fan Chat", icon: MessageCircle },
          { name: "Ask AI", icon: Bot }
        ].map((item) => {
          const Icon = item.icon;

          return (
            <button
              key={item.name}
              className={`menu-item ${
                activeTab === item.name ? "active" : ""
              }`}
              onClick={() => setActiveTab(item.name)}
            >
              <Icon size={19} />
              {item.name}
              <ChevronRight size={15} />
            </button>
          );
        })}

        <div className="profile">
          <User size={20} />
          <span>Cricket Fan</span>
        </div>

      </aside>

      {/* Main Content */}

      <main className="main">

        <header className="topbar">

          <div>
            <h2 style={headingStyle}>{activeTab}</h2>
            <p>Welcome to Krikbuzz Live</p>
          </div>

          <div className="live-status">
            <Radio size={17} />
            LIVE CENTRE
          </div>

        </header>

        {/* Overview Banner */}

        {activeTab === "Overview" && (
          <section className="welcome">

            <div>

              <p className="eyebrow">
                YOUR CRICKET EXPERIENCE
              </p>

              <h1>
                Every Ball.
                <br />
                Every Moment.
              </h1>

              <p>
                Follow the action, predict the game
                and connect with cricket fans.
              </p>

            </div>

            <div className="cricket-icon">🏏</div>

          </section>
        )}

        {/* Live Match Scorecard */}

        {(activeTab === "Overview" ||
          activeTab === "Live Matches") && (
          <>
            <section className="section">

              <div className="section-heading">

                <h2 style={headingStyle}>
                  Live Match Centre
                </h2>

                <span className="live-label">
                  ● DEMO MATCH
                </span>

              </div>

              {loading && (
                <p>Loading match data...</p>
              )}

              {matchError && (
                <p style={{ color: "red" }}>
                  {matchError}
                </p>
              )}

              {!loading && !match && !matchError && (
                <p>No matches available.</p>
              )}

              {match && (
                <div className="match-card">

                  <div className="match-header">

                    <span>{team1.toUpperCase()}</span>
                    <span>VS</span>
                    <span>{team2.toUpperCase()}</span>

                  </div>

                  <div className="score">

                    <div>
                      <h2 style={headingStyle}>{score}</h2>
                      <p>{team1}</p>
                    </div>

                    <div className="overs">
                      <span>OVERS</span>
                      <h3>{overs}</h3>
                    </div>

                    <div>
                      <h2 style={headingStyle}>Target</h2>
                      <p>{target} Runs</p>
                    </div>

                  </div>

                  <div className="match-footer">

                    <span>
                      Run Rate: {runRate}
                    </span>

                    <span>
                      Need {runsNeeded} from {ballsRemaining} balls
                    </span>

                  </div>

                  <p
                    style={{
                      marginTop: 15,
                      color: "#64748b"
                    }}
                  >
                    Venue: {match.venue || "Not available"}
                  </p>

                  <p
                    style={{
                      color: matchError ? "red" : "green",
                      fontSize: 13,
                      marginTop: 8
                    }}
                  >
                    {matchError
                      ? "Showing last available data"
                      : socketConnected
                        ? "● Database connected · Socket.IO connected"
                        : "● Database connected · Refreshes every 5 seconds"}
                  </p>

                </div>
              )}

            </section>

            {/* Match Statistics */}

            {match && (
              <section className="stats">

                <div className="stat-card">

                  <Activity />

                  <p>Current Run Rate</p>

                  <h2 style={headingStyle}>
                    {runRate}
                  </h2>

                </div>

                <div className="stat-card">

                  <Trophy />

                  <p>Wickets</p>

                  <h2 style={headingStyle}>
                    {wickets}
                  </h2>

                </div>

                <div className="stat-card">

                  <Radio />

                  <p>Overs</p>

                  <h2 style={headingStyle}>
                    {overs}
                  </h2>

                </div>

              </section>
            )}

          </>
        )}

        {/* Explore Features */}

        {activeTab === "Overview" && (
          <section className="section">

            <h2 style={headingStyle}>
              Explore Krikbuzz
            </h2>

            <div className="feature-grid">

              <div
                className="feature-card"
                onClick={() => setActiveTab("Predictions")}
                style={{ cursor: "pointer" }}
              >
                <Trophy />
                <h3 style={headingStyle}>Predictions</h3>
                <p>Predict the next over's runs.</p>
              </div>

              <div
                className="feature-card"
                onClick={() => setActiveTab("Fan Chat")}
                style={{ cursor: "pointer" }}
              >
                <MessageCircle />
                <h3 style={headingStyle}>Fan Chat</h3>
                <p>Connect with cricket fans.</p>
              </div>

              <div
                className="feature-card"
                onClick={() => setActiveTab("Ask AI")}
                style={{ cursor: "pointer" }}
              >
                <Bot />
                <h3 style={headingStyle}>Ask the Match</h3>
                <p>Your cricket assistant.</p>
              </div>

            </div>

          </section>
        )}

        {/* Predictions */}

        {activeTab === "Predictions" && (
          <section className="section">

            <div className="match-card">

              <Trophy color="#155a96" />

              <h2 style={headingStyle}>
                Match Predictions
              </h2>

              <p>Predict the runs in the next over.</p>

              <input
                style={inputStyle}
                type="number"
                min="0"
                step="1"
                placeholder="Enter predicted runs"
                value={prediction}
                onChange={(e) =>
                  setPrediction(e.target.value)
                }
                disabled={submittedPrediction !== null}
              />

              <button
                style={{
                  ...buttonStyle,
                  opacity:
                    submittedPrediction !== null ? 0.6 : 1
                }}
                onClick={submitPrediction}
                disabled={submittedPrediction !== null}
              >
                Submit Prediction
              </button>

              {submittedPrediction !== null && (
                <div style={{ marginTop: 15 }}>

                  <p style={{ color: "green" }}>
                    Prediction submitted: {submittedPrediction} runs.
                  </p>

                  <p>🔒 Prediction locked for this session.</p>

                </div>
              )}

              <p
                style={{
                  color: "#64748b",
                  marginTop: 12
                }}
              >
                Local prediction demo
              </p>

            </div>

          </section>
        )}

        {/* Fan Chat */}

        {activeTab === "Fan Chat" && (
          <section className="section">

            <div className="match-card">

              <MessageCircle color="#155a96" />

              <h2 style={headingStyle}>Fan Chat</h2>

              <p style={{ color: "#64748b" }}>
                Local chat demo
              </p>

              <div style={{ minHeight: 150 }}>

                {messages.length === 0 && (
                  <p>
                    No messages yet. Start the conversation!
                  </p>
                )}

                {messages.map((msg, index) => (
                  <div
                    key={index}
                    style={{
                      background: "#eaf2fb",
                      padding: 12,
                      margin: "8px 0",
                      borderRadius: 8,
                      color: "#172033"
                    }}
                  >
                    <strong>Cricket Fan:</strong> {msg}
                  </div>
                ))}

              </div>

              <input
                style={inputStyle}
                placeholder="Type your message..."
                value={message}
                maxLength={500}
                onChange={(e) =>
                  setMessage(e.target.value)
                }
                onKeyDown={(e) => {
                  if (e.key === "Enter") sendMessage();
                }}
              />

              <button
                style={buttonStyle}
                onClick={sendMessage}
              >
                Send Message
              </button>

            </div>

          </section>
        )}

        {/* Ask AI */}

        {activeTab === "Ask AI" && (
          <section className="section">

            <div className="match-card">

              <Bot color="#155a96" />

              <h2 style={headingStyle}>
                Ask the Match
              </h2>

              <p>
                Ask questions about the current match scorecard.
              </p>

              <p style={{ color: "#64748b" }}>
                Database-grounded rule-based assistant
              </p>

              <input
                style={inputStyle}
                placeholder="What is the current score?"
                value={question}
                onChange={(e) =>
                  setQuestion(e.target.value)
                }
                onKeyDown={(e) => {
                  if (e.key === "Enter") askMatch();
                }}
              />

              <button
                style={buttonStyle}
                onClick={askMatch}
              >
                Ask the Match
              </button>

              {answer && (
                <div
                  style={{
                    background: "#eaf2fb",
                    padding: 16,
                    borderRadius: 8,
                    marginTop: 20,
                    color: "#172033"
                  }}
                >
                  <strong>Match Assistant:</strong>
                  <p>{answer}</p>
                </div>
              )}

              <p
                style={{
                  color: "#64748b",
                  marginTop: 20,
                  fontSize: 13
                }}
              >
                Answers are based on available match data.
              </p>

            </div>

          </section>
        )}

      </main>

    </div>
  );
}

export default App;
