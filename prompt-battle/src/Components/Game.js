import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

const loadFont = () => {
  const link = document.createElement("link");
  link.href = "https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700&display=swap";
  link.rel = "stylesheet";
  document.head.appendChild(link);
};
loadFont();

function Game() {
  const navigate = useNavigate();
  const location = useLocation();
  const { roomId, nickname, numParticipants } = location.state || {};

  const [participants, setParticipants] = useState([]);
  const [socket, setSocket] = useState(null);
  const [phase, setPhase] = useState("waiting"); // "waiting", "battle", "voting", "leaderboard", "final"

  useEffect(() => {
    if (!roomId || !nickname) return;

    const ws = new WebSocket(`ws://127.0.0.1:8000/ws/rooms/${roomId}/?nickname=${nickname}`);

    ws.onopen = () => {
      console.log("✅ WebSocket connected");
      ws.send(JSON.stringify({ type: "join", nickname }));
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      console.log("📩 Received:", data);
    
      if (data.type === "player_list") {
        const players = data.data?.players || data.data || [];
        console.log("Received player_list:", players);
        setParticipants(players);
      }
    
      // Handle game phases directly
      else if (data.type === "round_start") {
        console.log("🎮 Round started:", data.data);
        setPhase("battle");
        navigate("/battle", { state: { roomId, nickname, participants, roundData: data.data } });
      } 
      else if (data.type === "voting_start") {
        console.log("🗳️ Voting started");
        setPhase("voting");
        navigate("/voting", { state: { roomId, nickname, participants, ws } });
      } 
      else if (data.type === "round_end") {
        console.log("🏁 Round ended");
        setPhase("leaderboard");
        navigate("/leaderboard", { state: { roomId, nickname, participants, ws } });
      } 
      else if (data.type === "game_over") {
        console.log("🎉 Game over");
        setPhase("final");
        navigate("/final-leaderboard", { state: { roomId, nickname, participants, ws } });
      }
    };
    

    ws.onclose = () => console.log("❌ WebSocket closed");
    ws.onerror = (err) => console.error("⚠️ WebSocket error:", err);

    setSocket(ws);
    return () => ws.close();
  }, [roomId, nickname]);

  // Send start_game signal
  const handleBattleStart = () => {
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ action: "start_game" }));
    }
  };

  if (!roomId || !nickname) {
    return <div style={styles.page}><div style={styles.card}>Invalid Access</div></div>;
  }

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <h2>Room: {roomId}</h2>
        <p><strong>Nickname:</strong> {nickname}</p>
        <p><strong>Max Participants:</strong> {numParticipants}</p>
        <h3 style={{ marginTop: "30px" }}>
          Current Participants ({participants.length})
        </h3>
        {participants.length === 0 ? (
          <p style={{ color: "#ccc" }}>No participants yet.</p>
        ) : (
          <ul style={styles.list}>
            {participants.map((p, index) => (
              <li key={index} style={styles.listItem}>{p}</li>
            ))}
          </ul>
        )}
        <button
          style={styles.startButton}
          onClick={handleBattleStart}
          onMouseEnter={(e) => Object.assign(e.currentTarget.style, styles.buttonHover)}
          onMouseLeave={(e) => Object.assign(e.currentTarget.style, styles.startButton)}
        >
          Start Game
        </button>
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
  },
  card: {
    background: "rgba(255,255,255,0.05)",
    padding: "30px",
    borderRadius: "16px",
    boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
    color: "#fff",
    textAlign: "center",
  },
  list: { listStyleType: "none", padding: 0 },
  listItem: {
    background: "rgba(255,255,255,0.05)",
    padding: "10px",
    borderRadius: "10px",
    marginBottom: "8px",
  },
  startButton: {
    marginTop: "30px",
    padding: "12px",
    fontSize: "1.1rem",
    borderRadius: "12px",
    border: "2px solid #00ff9d",
    background: "rgba(255,255,255,0.1)",
    color: "#00ff9d",
    cursor: "pointer",
  },
  buttonHover: { background: "rgba(0,255,157,0.2)", color: "#fff" },
};

export default Game;
