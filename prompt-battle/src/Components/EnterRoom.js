import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

const loadFont = () => {
  const link = document.createElement("link");
  link.href = "https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700&display=swap";
  link.rel = "stylesheet";
  document.head.appendChild(link);
};
loadFont();

function EnterRoom() {
  const navigate = useNavigate();
  const [roomId, setRoomId] = useState("");
  const [username, setUsername] = useState("");
  const [roomExists, setRoomExists] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // 🔹 Check if the room exists before joining
  const handleRoomIdSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!roomId.trim()) {
      setError("Please enter a Room ID.");
      return;
    }

    // OPTIONAL: Check room existence via backend if needed
    try {
      const resp = await fetch(`http://127.0.0.1:8000/api/rooms/check/${roomId}/`);
      if (resp.ok) {
        setRoomExists(true);
      } else {
        setRoomExists(false);
        setError("Room does not exist.");
      }
    } catch (err) {
      console.error(err);
      setError("Failed to check room existence.");
    }
  };

  // 🔹 Join the room via backend API
  const handleEnterClick = async () => {
    setError("");
    if (username.trim() === "") {
      setError("Please enter a username.");
      return;
    }
    if (!roomId.trim()) {
      setError("Invalid Room ID.");
      return;
    }

    setLoading(true);
    try {
      const resp = await fetch("http://127.0.0.1:8000/api/rooms/join/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          nickname: username,
          code: roomId,
        }),
      });

      if (!resp.ok) {
        const text = await resp.text();
        throw new Error(text || "Failed to join room.");
      }

      const data = await resp.json();
      console.log("✅ Joined room:", data);

      // 🔹 After successful join, go to Game screen
      navigate("/game", {
        state: {
          roomId,
          nickname: username,
          numParticipants: data.max_number_of_people, // optional
        },
      });
    } catch (err) {
      console.error("❌ Join failed:", err);
      setError(err.message || "Failed to join room.");
    } finally {
      setLoading(false);
    }
  };

  // same styles
  const cardStyle = {
    background: "rgba(255,255,255,0.05)",
    backdropFilter: "blur(12px)",
    padding: "30px 25px",
    borderRadius: "16px",
    boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
    display: "flex",
    flexDirection: "column",
    gap: "20px",
    width: "100%",
    maxWidth: "400px",
    color: "#fff",
    transition: "all 0.3s ease",
  };

  const inputStyle = {
    padding: "12px",
    fontSize: "1rem",
    borderRadius: "10px",
    border: "1px solid rgba(255,255,255,0.3)",
    background: "rgba(255,255,255,0.05)",
    color: "#fff",
    outline: "none",
  };

  const buttonStyle = {
    padding: "12px",
    fontSize: "1.1rem",
    borderRadius: "12px",
    border: "2px solid #00ff9d",
    background: "rgba(255,255,255,0.1)",
    color: "#00ff9d",
    cursor: "pointer",
    fontWeight: 600,
    transition: "all 0.3s ease",
    boxShadow: "0 0 20px rgba(0,255,157,0.5)",
  };

  const buttonHover = {
    background: "rgba(0,255,157,0.2)",
    color: "#fff",
    boxShadow: "0 0 40px rgba(0,255,157,0.9)",
    transform: "scale(1.05)",
  };

  const backButtonStyle = {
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
    transition: "all 0.3s ease",
    zIndex: 100,
  };

  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      background: "linear-gradient(135deg, #1f1f2e, #2a2a3f)",
      fontFamily: "'Poppins', sans-serif",
      padding: "20px",
      position: "relative",
    }}>
      <button
        style={backButtonStyle}
        onMouseEnter={(e) => Object.assign(e.currentTarget.style, buttonHover, { borderColor: "#ff0077", boxShadow: "0 0 40px rgba(255,0,119,0.9)" })}
        onMouseLeave={(e) => Object.assign(e.currentTarget.style, backButtonStyle)}
        onClick={() => navigate("/")}
      >
        Back
      </button>

      <div style={cardStyle}>
        <h2 style={{ textAlign: "center", fontSize: "2rem", marginBottom: "10px", letterSpacing: "1px" }}>
          Enter a Room
        </h2>

        {roomExists === null && (
          <form onSubmit={handleRoomIdSubmit} style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
            <input
              type="text"
              placeholder="Enter Room ID"
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
              style={inputStyle}
              required
            />
            <button
              type="submit"
              style={buttonStyle}
              onMouseEnter={(e) => Object.assign(e.currentTarget.style, buttonHover)}
              onMouseLeave={(e) => Object.assign(e.currentTarget.style, buttonStyle)}
            >
              Check Room
            </button>
          </form>
        )}

        {roomExists && (
          <div style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
            <input
              type="text"
              placeholder="Enter Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              style={inputStyle}
            />
            <button
              onClick={handleEnterClick}
              style={buttonStyle}
              onMouseEnter={(e) => Object.assign(e.currentTarget.style, buttonHover)}
              onMouseLeave={(e) => Object.assign(e.currentTarget.style, buttonStyle)}
              disabled={loading}
            >
              {loading ? "Joining..." : "Enter"}
            </button>
          </div>
        )}

        {error && <p style={{ color: "#ff4d6d", marginTop: "10px", textAlign: "center" }}>{error}</p>}
      </div>
    </div>
  );
}

export default EnterRoom;
