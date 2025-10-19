import React, { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

// Load Poppins font
const loadFont = () => {
  const link = document.createElement("link");
  link.href = "https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700&display=swap";
  link.rel = "stylesheet";
  document.head.appendChild(link);
};
loadFont();

function Battle() {
  const navigate = useNavigate();
  const location = useLocation();
  const { roomId, nickname, roundData } = location.state || {};
  const currentRound = roundData?.round ?? 1; // fallback if not provided
  console.log(roundData);
  const idea = roundData.idea;
  const wsRef = useRef(null);

  const topics = [
    "A futuristic city underwater",
    "A cat leading a robot army",
    "A fantasy forest at sunset",
    "A medieval warrior riding a dragon",
    "A space station marketplace",
  ];

  const [topic, setTopic] = useState("");
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [wsStatus, setWsStatus] = useState("connecting"); // "connecting" | "open" | "closed"

  // Pick a topic once
  useEffect(() => {
    const randomTopic = topics[Math.floor(Math.random() * topics.length)];
    setTopic(randomTopic);
  }, []);

  // Connect WS on mount
  useEffect(() => {
    const url =
      roomId && nickname
        ? `ws://127.0.0.1:8000/ws/rooms/${roomId}/?nickname=${encodeURIComponent(nickname)}`
        : `ws://127.0.0.1:8000/ws/rooms/lobby/`;

    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => {
      setWsStatus("open");
      console.log("✅ Battle WS connected");
      if (nickname) {
        ws.send(JSON.stringify({ type: "join", nickname, roomId }));
      }
    };

    ws.onmessage = (event) => {
      let data;
      try {
        data = JSON.parse(event.data);
      } catch {
        data = { type: "raw", data: event.data };
      }

      console.log("📩 Battle received:", data);

      // Navigate to Voting when server signals the start
      if (data.type === "vote_start" || data.type === "voting_start") {
        const matches = data.data?.matches || [];
        const round = data.data?.round || 1;
        navigate("/voting", {
          state: { roomId, nickname, matches, round },
        });
        
      }

      // Optional: handle other events here
      if (data.type === "player_list") {
        // ...
      }
      if (data.type === "round_end") {
        // ...
      }
    };

    ws.onclose = () => {
      setWsStatus("closed");
      console.log("❌ Battle WS closed");
    };
    ws.onerror = (err) => console.error("⚠️ Battle WS error:", err);

    return () => {
      try {
        ws.close(1000, "Battle unmount");
      } catch {}
      wsRef.current = null;
    };
  }, [roomId, nickname, navigate]);

  // Submit -> tell server you're done (no timer)
  const handleGenerate = () => {
    if (!prompt.trim()) return;

    setLoading(true);

    // Simulate generation (replace with your actual generation)
    setTimeout(() => {
      const url =
        "https://upload.wikimedia.org/wikipedia/commons/thumb/4/4d/Cat_November_2010-1a.jpg/960px-Cat_November_2010-1a.jpg";
      setImageUrl(url);
      setLoading(false);

      // Send your required submit format
      const ws = wsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(
          JSON.stringify({
            action: "submit",
            round: currentRound,   // comes from roundData or falls back to 1
            nickname: nickname,
            prompt: prompt,
            content: idea,        // or a caption/description you prefer
          })
        );
      }
      // Do NOT navigate here; wait for server's vote_start
    }, 1500);
  };

  return (
    <div style={styles.page}>
      {/* Back Button */}
      <button
        style={styles.backButton}
        onClick={() => navigate("/")}
        onMouseEnter={(e) => Object.assign(e.currentTarget.style, styles.backHover)}
        onMouseLeave={(e) => Object.assign(e.currentTarget.style, styles.backButton)}
      >
        Back
      </button>

      <div style={styles.card}>
        <h2>Battle Stage</h2>
        <p><strong>Topic:</strong> {idea}</p>

        {!imageUrl && (
          <div style={styles.form}>
            <input
              type="text"
              placeholder="Enter your prompt here"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              style={styles.input}
              disabled={loading}
            />
            <button
              onClick={handleGenerate}
              style={styles.button}
              disabled={loading || wsStatus !== "open"}
              onMouseEnter={(e) => Object.assign(e.currentTarget.style, styles.buttonHover)}
              onMouseLeave={(e) => Object.assign(e.currentTarget.style, styles.button)}
              title={wsStatus !== "open" ? "Waiting for connection..." : "Submit your work"}
            >
              {loading ? "Generating…" : "Generate & Submit"}
            </button>
          </div>
        )}

        {loading && <p>Loading... ⏳</p>}

        {imageUrl && (
          <div style={{ marginTop: "20px" }}>
            
            <p>Submission sent. Waiting for server to start voting…</p>
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    background: "linear-gradient(135deg, #1f1f2e, #2a2a3f)",
    fontFamily: "'Poppins', sans-serif",
    padding: "20px",
    position: "relative",
  },
  card: {
    background: "rgba(255,255,255,0.05)",
    backdropFilter: "blur(12px)",
    padding: "30px 25px",
    borderRadius: "16px",
    boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
    display: "flex",
    flexDirection: "column",
    gap: "20px",
    width: "100%",
    maxWidth: "500px",
    color: "#fff",
    textAlign: "center",
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "15px",
    marginTop: "20px",
  },
  input: {
    padding: "10px",
    fontSize: "1rem",
    borderRadius: "12px",
    border: "1px solid rgba(0,255,157,0.5)",
    background: "rgba(255,255,255,0.05)",
    color: "#00ff9d",
    outline: "none",
  },
  button: {
    padding: "10px",
    fontSize: "1.1rem",
    borderRadius: "12px",
    border: "2px solid #00ff9d",
    background: "rgba(255,255,255,0.1)",
    color: "#00ff9d",
    cursor: "pointer",
    fontWeight: 600,
    boxShadow: "0 0 20px rgba(0,255,157,0.5)",
    transition: "all 0.3s ease",
  },
  buttonHover: {
    background: "rgba(0,255,157,0.2)",
    color: "#fff",
    boxShadow: "0 0 40px rgba(0,255,157,0.9)",
    transform: "scale(1.05)",
  },
  backButton: {
    position: "fixed",
    top: "20px",
    left: "20px",
    padding: "12px 18px",
    borderRadius: "12px",
    border: "2px solid #ff0077",
    background: "rgba(255,255,255,0.05)",
    color: "#ff0077",
    cursor: "pointer",
    boxShadow: "0 0 20px rgba(255,0,119,0.5)",
    fontWeight: 600,
    zIndex: 100,
    transition: "all 0.3s ease",
  },
  backHover: {
    background: "rgba(255,0,119,0.2)",
    color: "#fff",
    boxShadow: "0 0 40px rgba(255,0,119,0.9)",
    transform: "scale(1.05)",
  },
  image: {
    width: "100%",
    borderRadius: "12px",
    boxShadow: "0 0 20px rgba(0,255,157,0.5)",
  },
};

export default Battle;
