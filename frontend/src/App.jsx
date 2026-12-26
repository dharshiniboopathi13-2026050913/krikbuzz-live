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
  const [session, setSession] = useState(null);
  const [registerMode, setRegisterMode] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authNotice, setAuthNotice] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [predictionNotice, setPredictionNotice] = useState("");
  const [predictionBusy, setPredictionBusy] = useState(false);
  const [history, setHistory] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [listError, setListError] = useState("");
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [chatNotice, setChatNotice] = useState("");
const [chatBusy, setChatBusy] = useState(false);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [match, setMatch] = useState(null);
  const [matchError, setMatchError] = useState("");
  const [loading, setLoading] = useState(true);
  const [socketConnected, setSocketConnected] = useState(false);

  const API_URL =
    import.meta.env.VITE_API_URL || "http://localhost:5000";

  // Real-time match updates and missed-ball recovery
  useEffect(() => {
    let currentMatch = null;
    let disposed = false;

    function mergeMatch(incoming, extraBalls = []) {
      if (disposed || !incoming) return;

      const sameMatch = currentMatch?._id === incoming._id;
      const previous = sameMatch ? currentMatch : null;
      const events = new Map();

      [
        ...(previous?.balls || []),
        ...(incoming.balls || []),
        ...extraBalls
      ].forEach(ball => {
        events.set(ball.sequence, ball);
      });

      const sortedBalls = [...events.values()].sort(
        (a, b) => a.sequence - b.sequence
      );

      const latest =
        previous &&
        (previous.lastSequence || 0) >
          (incoming.lastSequence || 0)
          ? previous
          : incoming;

      currentMatch = {
        ...latest,
        balls: sortedBalls
      };

      setMatch(currentMatch);
      setMatchError("");
    }

    function getLastSequence() {
      let sequence = 0;

      for (const ball of currentMatch?.balls || []) {
        if (ball.sequence === sequence + 1) {
          sequence = ball.sequence;
        } else if (ball.sequence > sequence + 1) {
          break;
        }
      }

      return sequence;
    }

    async function recoverMissedBalls() {
      if (!currentMatch || disposed) return;

      const matchId = currentMatch._id;
      const after = getLastSequence();

      try {
        const response = await fetch(
          `${API_URL}/api/matches/${matchId}/balls?after=${after}`
        );

        if (!response.ok) {
          throw new Error("Replay failed");
        }

        const data = await response.json();

        if (!disposed && currentMatch?._id === matchId) {
          mergeMatch(currentMatch, data.balls || []);
        }
      } catch (error) {
        console.error("Replay error:", error);
      }
    }

    async function fetchMatch() {
      try {
        const response = await fetch(
          `${API_URL}/api/matches`
        );

        if (!response.ok) {
          throw new Error("Unable to fetch match");
        }

        const data = await response.json();

        const sortedMatches = [...data].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
);

const selectedMatch =
    sortedMatches.find(item => item.status === "Live") ||
    sortedMatches[0] ||
    null;

        if (disposed) return;

        if (selectedMatch) {
          mergeMatch(selectedMatch);
          await recoverMissedBalls();
        } else {
          currentMatch = null;
          setMatch(null);
          setMatchError("");
        }
      } catch (error) {
        console.error(error);

        if (!disposed) {
          setMatchError("Unable to load match data");
        }
      } finally {
        if (!disposed) setLoading(false);
      }
    }

    const socket = io(API_URL, {
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000
    });

    socket.on("connect", async () => {
      setSocketConnected(true);
      await recoverMissedBalls();
      await fetchMatch();
    });

    socket.on("disconnect", () => {
      setSocketConnected(false);
    });

    socket.on("connect_error", () => {
      setSocketConnected(false);
    });

    socket.on("matchUpdated", fetchMatch);

    socket.on("ballUpdate", async data => {
      if (!data?.match || !data?.ball) return;

      if (
        currentMatch &&
        data.matchId !== currentMatch._id
      ) {
        return;
      }

      const previousSequence = getLastSequence();

      mergeMatch(data.match, [data.ball]);

      if (data.ball.sequence > previousSequence + 1) {
        await recoverMissedBalls();
      }
    });

    fetchMatch();

    const interval = setInterval(fetchMatch, 5000);

    return () => {
      disposed = true;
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

  const firstInningsRuns =
    Number((match?.score1 || "0/0").split("/")[0]);

const firstInningsWickets =
    Number((match?.score1 || "0/0").split("/")[1]);

const isChasing = Boolean(match) && (
    Number(match.overs1 || "0.0") >= 20 ||
    firstInningsWickets >= 10
);

const target = isChasing
    ? firstInningsRuns + 1
    : 0;

const chasingRuns =
    Number((match?.score2 || "0/0").split("/")[0]);

const runsNeeded = isChasing
    ? Math.max(0, target - chasingRuns)
    : 0;

const [chaseOvers, chaseExtraBalls] =
    (match?.overs2 || "0.0").split(".").map(Number);

const chaseBallsBowled =
    chaseOvers * 6 + (chaseExtraBalls || 0);

const ballsRemaining = Math.max(
    0,
    120 - (isChasing ? chaseBallsBowled : ballsBowled)
);

  const runRate =
    ballsBowled > 0
      ? ((runs * 6) / ballsBowled).toFixed(2)
      : "0.00";

  const requiredRunRate =
    ballsRemaining > 0
      ? ((runsNeeded * 6) / ballsRemaining).toFixed(2)
      : "—";

  // API request helper
  async function request(path, options = {}) {
    const response = await fetch(
      `${API_URL}${path}`,
      options
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Request failed");
    }

    return data;
  }

  // Registration and login
  async function handleAuth(e) {
    e.preventDefault();

    setAuthBusy(true);
    setAuthNotice("");

    try {
      const data = await request(
        `/api/auth/${registerMode ? "register" : "login"}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(
            registerMode
              ? { name, email, password }
              : { email, password }
          )
        }
      );

      if (registerMode) {
        setRegisterMode(false);
        setAuthNotice(
          "Registration successful. Please log in."
        );
      } else {
        setSession({
          token: data.token,
          user: data.user
        });

        setAuthNotice("");
      }

      setPassword("");

    } catch (error) {
      setAuthNotice(error.message);
    } finally {
      setAuthBusy(false);
    }
  }

  // Prediction details
  const matchId = match?._id;
  const token = session?.token;

  const targetOver =
    completedOvers + (extraBalls === 0 ? 1 : 2);

  const alreadyPredicted = history.some(
    p =>
      p.match === matchId &&
      p.innings === 1 &&
      p.targetOver === targetOver
  );

  // Fetch prediction history and leaderboard
  useEffect(() => {
    let cancelled = false;

    async function refresh() {
      try {
        const [board, mine] = await Promise.all([
          matchId
            ? request(
                `/api/predictions/leaderboard/${matchId}`
              )
            : [],

          token
            ? request("/api/predictions/my", {
                headers: {
                  Authorization: `Bearer ${token}`
                }
              })
            : []
        ]);

        if (!cancelled) {
          setLeaderboard(board);
          setHistory(mine);
          setListError("");
        }

      } catch (error) {
        if (!cancelled) {
          setListError(error.message);
        }
      }
    }

    refresh();

    const timer = setInterval(refresh, 3000);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [API_URL, matchId, token, match?.lastSequence]);

  // Submit prediction to backend
  async function submitPrediction() {
    const value = Number(prediction);

    if (
      !token ||
      !matchId ||
      predictionBusy ||
      alreadyPredicted
    ) {
      return;
    }

    if (
      !prediction.trim() ||
      !Number.isSafeInteger(value) ||
      value < 0
    ) {
      setPredictionNotice(
        "Please enter a valid prediction"
      );
      return;
    }

    setPredictionBusy(true);

    try {
      const data = await request("/api/predictions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          matchId,
          innings: 1,
          predictedRuns: value
        })
      });

      setHistory(previous => [
        data.prediction,
        ...previous.filter(
          p => p._id !== data.prediction._id
        )
      ]);

      setPredictionNotice(
        `Prediction submitted for over ${data.prediction.targetOver}.`
      );

      setPrediction("");

    } catch (error) {
      setPredictionNotice(error.message);
    } finally {
      setPredictionBusy(false);
    }
  }

  // Fan chat
useEffect(() => {
  if (!matchId) return;

  let cancelled = false;

  setMessages([]);
  setChatNotice("");

  function mergeMessages(incoming) {
    if (cancelled) return;

    setMessages(previous => {
      const merged = new Map();

      [...previous, ...incoming].forEach(msg => {
        merged.set(msg._id, msg);
      });

      return [...merged.values()]
        .sort(
          (a, b) =>
            new Date(a.createdAt) -
            new Date(b.createdAt)
        )
        .slice(-100);
    });
  }

  async function loadChat() {
    try {
      const data = await request(
        `/api/chat/${matchId}`
      );

      mergeMessages(data);
    } catch (error) {
      if (!cancelled) {
        setChatNotice(error.message);
      }
    }
  }

  const socket = io(API_URL);

  socket.on("connect", loadChat);

  socket.on("chatMessage", chat => {
    if (chat.match === matchId) {
      mergeMessages([chat]);
    }
  });

  loadChat();

  return () => {
    cancelled = true;
    socket.removeAllListeners();
    socket.disconnect();
  };
}, [API_URL, matchId]);

async function sendMessage() {
  if (!token) {
    setChatNotice("Please log in from Predictions.");
    return;
  }

  if (!message.trim() || !matchId || chatBusy) {
    return;
  }

  setChatBusy(true);
  setChatNotice("");

  try {
    const data = await request("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        matchId,
        message: message.trim()
      })
    });

    setMessages(previous =>
      previous.some(msg => msg._id === data.chat._id)
        ? previous
        : [...previous, data.chat].slice(-100)
    );

    setMessage("");
    setChatNotice("Message sent successfully.");

  } catch (error) {
    setChatNotice(error.message);
  } finally {
    setChatBusy(false);
  }
}

  // Match assistant
  
function askMatch() {
  const q = question.toLowerCase().trim();

  if (!q) return;

  if (!match || matchError) {
    setAnswer("Match data is currently unavailable.");
    return;
  }

  const events = [...(match.balls || [])]
    .sort((a, b) => b.sequence - a.sequence);

  const latest = events[0];

  const unavailable =
    "I don't have enough verified match data to answer that question.";

  if (/\b(win|winner|chance|probability|predict)\b/.test(q)) {
    setAnswer(unavailable);
  }

  else if (/\b(last|latest|recent)\b/.test(q)) {
    setAnswer(
      latest
        ? `Latest delivery: ${latest.commentary}`
        : "No ball events are available yet."
    );
  }

  else if (q.includes("summary")) {
    setAnswer(
      `${team1}: ${match.score1} (${match.overs1} overs). ` +
      `${team2}: ${match.score2} (${match.overs2} overs). ` +
      `Status: ${match.status}. ` +
      `Venue: ${match.venue || "Unavailable"}.`
    );
  }

  else if (
    q.includes("required run rate") ||
    q.includes("target") ||
    q.includes("need")
  ) {
    setAnswer(
      "A confirmed chase target and innings order are required to answer this accurately."
    );
  }

  else if (q.includes("wicket")) {
    setAnswer(
      `${team1} has lost ${wickets} wickets.`
    );
  }

  else if (q.includes("run rate")) {
    setAnswer(
      `${team1}'s current run rate is ${runRate}.`
    );
  }

  else if (q.includes("remaining") || q.includes("balls left")) {
    setAnswer(
      `${team1} has ${wickets >= 10 ? 0 : ballsRemaining} scheduled legal balls remaining.`
    );
  }

  else if (q.includes("over")) {
    setAnswer(
      `${team1}: ${match.overs1} overs. ` +
      `${team2}: ${match.overs2} overs.`
    );
  }

  else if (q.includes("score")) {
    setAnswer(
      `${team1}: ${match.score1}. ` +
      `${team2}: ${match.score2}.`
    );
  }

  else if (q.includes("venue")) {
    setAnswer(
      `Match venue: ${match.venue || "Unavailable"}.`
    );
  }

  else if (q.includes("status")) {
    setAnswer(`Match status: ${match.status}.`);
  }

  else {
    setAnswer(unavailable);
  }
}


  // Styles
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

  const predictionDisabled =
    !session ||
    alreadyPredicted ||
    predictionBusy ||
    !match ||
    !!matchError ||
    targetOver > 20 ||
    wickets >= 10 ||
    match.status !== "Live";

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
        ].map(item => {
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
          <span>
            {session?.user.name || "Cricket Fan"}
          </span>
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
                      <h2 style={headingStyle}>
                        {score}
                      </h2>
                      <p>{team1}</p>
                    </div>

                    <div className="overs">
                      <span>OVERS</span>
                      <h3>{overs}</h3>
                    </div>

                    <div>
                      <h2 style={headingStyle}>
                        Target
                      </h2>
                      <p>{isChasing ? `${target} Runs` : "Yet to be set"}</p>
                    </div>

                  </div>

                  <div className="match-footer">

                    <span>
                      Run Rate: {runRate}
                    </span>

                    <span>
    {isChasing
        ? runsNeeded === 0
            ? "Target achieved"
            : `Need ${runsNeeded} runs from ${ballsRemaining} balls`
        : "First innings in progress"}
</span>

                  </div>

                  <p
                    style={{
                      marginTop: 15,
                      color: "#64748b"
                    }}
                  >
                    Venue: {match.venue || "Unavailable"}
                  </p>

                  <p
                    style={{
                      color: matchError
                        ? "red"
                        : "green",
                      fontSize: 13
                    }}
                  >
                    {matchError
                      ? "Showing last available data"
                      : `● Database connected · ${
                          socketConnected
                            ? "Socket.IO connected"
                            : "Socket.IO reconnecting"
                        }`}
                  </p>

                </div>
              )}

            </section>

            {/* Live Ball Commentary */}

            {match && (
              <section className="section">

                <div className="match-card">

                  <h2 style={headingStyle}>
                    Live Ball Commentary
                  </h2>

                  <p style={{ color: "#64748b" }}>
                    Latest sequence:{" "}
                    {match.lastSequence || 0}
                  </p>

                  <div
                    style={{
                      maxHeight: 350,
                      overflowY: "auto",
                      marginTop: 15
                    }}
                  >

                    {!match.balls?.length && (
                      <p>No ball events available yet.</p>
                    )}

                    {[...(match.balls || [])]
                      .reverse()
                      .map(ball => (
                        <div
                          key={ball.sequence}
                          style={{
                            background: "#eaf2fb",
                            padding: 15,
                            marginBottom: 10,
                            borderRadius: 8,
                            color: "#172033"
                          }}
                        >

                          <strong>
                            #{ball.sequence} ·{" "}
                            {ball.innings === 1
                              ? team1
                              : team2}{" "}
                            · {ball.over} overs
                          </strong>

                          <p>{ball.commentary}</p>

                          <small>
                            Runs: {ball.runs}
                            {" | "}
                            {ball.wicket
                              ? "WICKET"
                              : "No wicket"}
                            {" | "}
                            {ball.legalBall
                              ? "Legal ball"
                              : "Extra delivery"}
                          </small>

                        </div>
                      ))}

                  </div>

                </div>

              </section>
            )}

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
                onClick={() =>
                  setActiveTab("Predictions")
                }
                style={{ cursor: "pointer" }}
              >
                <Trophy />
                <h3 style={headingStyle}>
                  Predictions
                </h3>
                <p>Predict the next over's runs.</p>
              </div>

              <div
                className="feature-card"
                onClick={() =>
                  setActiveTab("Fan Chat")
                }
                style={{ cursor: "pointer" }}
              >
                <MessageCircle />
                <h3 style={headingStyle}>
                  Fan Chat
                </h3>
                <p>Connect with cricket fans.</p>
              </div>

              <div
                className="feature-card"
                onClick={() =>
                  setActiveTab("Ask AI")
                }
                style={{ cursor: "pointer" }}
              >
                <Bot />
                <h3 style={headingStyle}>
                  Ask the Match
                </h3>
                <p>Your cricket assistant.</p>
              </div>

            </div>

          </section>
        )}

        {/* Predictions and Authentication */}

        {activeTab === "Predictions" && (
          <section className="section">

            {/* Fan Account */}

            <div className="match-card">

              <User color="#155a96" />

              <h2 style={headingStyle}>
                Fan Account
              </h2>

              {session ? (
                <div>

                  <p>
                    Signed in as {session.user.name}
                    {" "}({session.user.role})
                  </p>

                  <button
                    style={buttonStyle}
                    disabled={predictionBusy}
                    onClick={() => {
                      setSession(null);
                      setHistory([]);
                      setPredictionNotice("");
                      setAuthNotice("");
                      setListError("");
                    }}
                  >
                    Logout
                  </button>

                </div>
              ) : (
                <form onSubmit={handleAuth}>

                  {registerMode && (
                    <input
                      style={inputStyle}
                      placeholder="Name"
                      value={name}
                      onChange={e =>
                        setName(e.target.value)
                      }
                      required
                    />
                  )}

                  <input
                    style={inputStyle}
                    type="email"
                    placeholder="Email"
                    value={email}
                    onChange={e =>
                      setEmail(e.target.value)
                    }
                    required
                  />

                  <input
                    style={inputStyle}
                    type="password"
                    placeholder="Password"
                    value={password}
                    onChange={e =>
                      setPassword(e.target.value)
                    }
                    minLength={
                      registerMode ? 8 : undefined
                    }
                    required
                  />

                  <button
                    style={buttonStyle}
                    disabled={authBusy}
                    type="submit"
                  >
                    {authBusy
                      ? "Please wait..."
                      : registerMode
                        ? "Register"
                        : "Login"}
                  </button>

                  {" "}

                  <button
                    style={buttonStyle}
                    disabled={authBusy}
                    type="button"
                    onClick={() => {
                      setRegisterMode(!registerMode);
                      setAuthNotice("");
                    }}
                  >
                    {registerMode
                      ? "Back to login"
                      : "Create account"}
                  </button>

                  <p role="status">
                    {authNotice}
                  </p>

                </form>
              )}

            </div>

            {/* Submit Prediction */}

            <div
              className="match-card"
              style={{ marginTop: 16 }}
            >

              <Trophy color="#155a96" />

              <h2 style={headingStyle}>
                Match Predictions
              </h2>

              <p>
                {match
                  ? `${team1} · Upcoming over ${targetOver}`
                  : "Waiting for match data"}
              </p>

              {!session && (
                <p>Log in to submit a prediction.</p>
              )}

              {targetOver > 20 && (
                <p>No upcoming over available.</p>
              )}

              {alreadyPredicted && (
                <p style={{ color: "green" }}>
                  You already predicted this over.
                </p>
              )}

              <input
                style={inputStyle}
                type="number"
                min="0"
                step="1"
                placeholder="Enter predicted runs"
                value={prediction}
                onChange={e =>
                  setPrediction(e.target.value)
                }
                disabled={predictionDisabled}
              />

              <button
                style={{
                  ...buttonStyle,
                  opacity: predictionDisabled ? 0.6 : 1
                }}
                onClick={submitPrediction}
                disabled={predictionDisabled}
              >
                {predictionBusy
                  ? "Submitting..."
                  : "Submit Prediction"}
              </button>

              <p role="status">
                {predictionNotice}
              </p>

            </div>

            {/* Prediction History */}

            {session && (
              <div
                className="match-card"
                style={{ marginTop: 16 }}
              >

                <h2 style={headingStyle}>
                  My Predictions
                </h2>

                {!history.length && (
                  <p>No predictions yet.</p>
                )}

                {history.map(p => (
                  <div
                    key={p._id}
                    style={{
                      padding: 12,
                      borderBottom: "1px solid #cbd5e1"
                    }}
                  >

                    <strong>
                      Innings {p.innings} · Over{" "}
                      {p.targetOver} · {p.status}
                    </strong>

                    <p>
                      Predicted: {p.predictedRuns}
                      {" | "}
                      Actual: {p.actualRuns ?? "—"}
                      {" | "}
                      Points: {p.points}
                    </p>

                  </div>
                ))}

              </div>
            )}

            {/* Leaderboard */}

            <div
              className="match-card"
              style={{ marginTop: 16 }}
            >

              <Trophy color="#155a96" />

              <h2 style={headingStyle}>
                Match Leaderboard
              </h2>

              {listError && (
                <p
                  role="alert"
                  style={{ color: "red" }}
                >
                  {listError}
                </p>
              )}

              {!leaderboard.length && (
                <p>No scored predictions yet.</p>
              )}

              {leaderboard.map(row => (
                <div
                  key={row.userId}
                  style={{
                    background: "#eaf2fb",
                    color: "#172033",
                    padding: 15,
                    marginTop: 10,
                    borderRadius: 8
                  }}
                >

                  <strong>
                    {row.rank === 1 ? "🏆 " : ""}
                    #{row.rank} · {row.name}
                  </strong>

                  <p>
                    {row.totalPoints} points
                    {" · "}
                    {row.correctPredictions}/
                    {row.predictions} correct
                  </p>

                </div>
              ))}

            </div>

          </section>
        )}

        {/* Fan Chat */}

{activeTab === "Fan Chat" && (
  <section className="section">

    <div className="match-card">

      <MessageCircle color="#155a96" />

      <h2 style={headingStyle}>
        Fan Chat
      </h2>

      <p style={{ color: "#64748b" }}>
        Real-time moderated fan conversation
      </p>

      {!session && (
        <p>
          Please log in to join the conversation.
        </p>
      )}

      {!session && (
        <button
          style={buttonStyle}
          onClick={() => setActiveTab("Predictions")}
        >
          Login / Register
        </button>
      )}

      <div
        style={{
          minHeight: 150,
          maxHeight: 400,
          overflowY: "auto",
          marginTop: 15
        }}
      >

        {messages.length === 0 && (
          <p>No messages yet.</p>
        )}

        {messages.map(msg => (
          <div
            key={msg._id}
            style={{
              background: "#eaf2fb",
              padding: 12,
              margin: "8px 0",
              borderRadius: 8,
              color: "#172033",
              textAlign: "left"
            }}
          >

            <strong>{msg.name}</strong>

            <p>{msg.message}</p>

            <small style={{ color: "#64748b" }}>
              {new Date(msg.createdAt).toLocaleTimeString()}
            </small>

          </div>
        ))}

      </div>

      <input
        style={inputStyle}
        placeholder="Type your message..."
        value={message}
        maxLength={500}
        disabled={!session || !matchId || chatBusy}
        onChange={e => setMessage(e.target.value)}
        onKeyDown={e => {
          if (e.key === "Enter") {
            sendMessage();
          }
        }}
      />

      <button
        style={{
          ...buttonStyle,
          opacity: !session || chatBusy ? 0.6 : 1
        }}
        disabled={!session || !matchId || chatBusy}
        onClick={sendMessage}
      >
        {chatBusy ? "Sending..." : "Send Message"}
      </button>

      <p role="status">{chatNotice}</p>

      <p
        style={{
          color: "#64748b",
          fontSize: 13,
          marginTop: 15
        }}
      >
        Moderated chat · Maximum 5 messages per 10 seconds
      </p>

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
                Ask questions about the current match
                scorecard.
              </p>

              <p style={{ color: "#64748b" }}>
                Database-grounded rule-based assistant
              </p>

              <input
                style={inputStyle}
                placeholder="What is the current score?"
                value={question}
                onChange={e =>
                  setQuestion(e.target.value)
                }
                onKeyDown={e => {
                  if (e.key === "Enter") {
                    askMatch();
                  }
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