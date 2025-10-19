import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

const loadFont = () => {
  const link = document.createElement("link");
  link.href = "https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700&display=swap";
  link.rel = "stylesheet";
  document.head.appendChild(link);
};
loadFont();

function CreateRoom() {
  const navigate = useNavigate();
  const [numParticipants, setNumParticipants] = useState("");
  const [nickname, setNickname] = useState("");
  const [step, setStep] = useState(1);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRoomSetup = (e) => {
    e.preventDefault();
    if (!numParticipants || parseInt(numParticipants) <= 0) {
      setError("Please enter a valid number of participants.");
      return;
    }
    setError("");
    setStep(2);
  };

  const handleCreateClick = async () => {
    if (nickname.trim() === "") {
      setError("Please enter your nickname.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch("http://127.0.0.1:8000/api/rooms/create/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          host: nickname,
          max_number: parseInt(numParticipants),
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to create room (${response.status})`);
      }

      const data = await response.json();
      // assuming backend returns: { code: "abcd12", host: "name", max_number: 4 }
      const roomCode = data.code;

      navigate("/game", { state: { roomId: roomCode, nickname, numParticipants } });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // === styles ===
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
    transition: "border 0.3s",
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
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        background: "linear-gradient(135deg, #1f1f2e, #2a2a3f)",
        fontFamily: "'Poppins', sans-serif",
        padding: "20px",
        position: "relative",
      }}
    >
      <button
        style={backButtonStyle}
        onMouseEnter={(e) =>
          Object.assign(e.currentTarget.style, buttonHover, {
            borderColor: "#ff0077",
            boxShadow: "0 0 40px rgba(255,0,119,0.9)",
          })
        }
        onMouseLeave={(e) => Object.assign(e.currentTarget.style, backButtonStyle)}
        onClick={() => navigate("/")}
      >
        Back
      </button>

      <div style={cardStyle}>
        <h2
          style={{
            textAlign: "center",
            fontSize: "2rem",
            marginBottom: "10px",
            letterSpacing: "1px",
          }}
        >
          Create a Room
        </h2>

        {step === 1 && (
          <form onSubmit={handleRoomSetup} style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
            <input
              type="number"
              placeholder="Number of Participants"
              value={numParticipants}
              onChange={(e) => setNumParticipants(e.target.value)}
              style={inputStyle}
              min="1"
              required
            />
            <button
              type="submit"
              style={buttonStyle}
              onMouseEnter={(e) => Object.assign(e.currentTarget.style, buttonHover)}
              onMouseLeave={(e) => Object.assign(e.currentTarget.style, buttonStyle)}
            >
              Next
            </button>
          </form>
        )}

        {step === 2 && (
          <div style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
            <input
              type="text"
              placeholder="Enter Your Nickname"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              style={inputStyle}
            />
            <button
              onClick={handleCreateClick}
              style={buttonStyle}
              onMouseEnter={(e) => Object.assign(e.currentTarget.style, buttonHover)}
              onMouseLeave={(e) => Object.assign(e.currentTarget.style, buttonStyle)}
              disabled={loading}
            >
              {loading ? "Creating..." : "Create Room"}
            </button>
          </div>
        )}

        {error && <p style={{ color: "#ff4d6d", marginTop: "10px", textAlign: "center" }}>{error}</p>}
      </div>
    </div>
  );
}

export default CreateRoom;
