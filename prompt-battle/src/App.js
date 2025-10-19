import React from "react";
import { BrowserRouter as Router, Routes, Route, Link } from "react-router-dom";
import EnterRoom from "./Components/EnterRoom";
import CreateRoom from "./Components/CreateRoom";
import Game from "./Components/Game";
import Battle from "./Components/Battle";
import Voting from "./Components/Voting";
import LeaderBoard from "./Components/LeaderBoard";

// Load Google Font
const loadFont = () => {
  const link = document.createElement("link");
  link.href = "https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700&display=swap";
  link.rel = "stylesheet";
  document.head.appendChild(link);
};
loadFont();

function Home() {
  const buttonStyle = {
    background: "rgba(255,255,255,0.1)",
    border: "2px solid #00ff9d",
    color: "#00ff9d",
    padding: "16px 32px",
    fontSize: "1.2rem",
    fontWeight: 600,
    borderRadius: "12px",
    cursor: "pointer",
    boxShadow: "0 0 20px rgba(0,255,157,0.5)",
    backdropFilter: "blur(6px)",
    transition: "all 0.3s ease",
  };

  const buttonHover = {
    background: "rgba(0,255,157,0.2)",
    color: "#fff",
    boxShadow: "0 0 40px rgba(0,255,157,0.9)",
    transform: "scale(1.05)",
  };

  return (
    <div style={styles.container}>
      <h1 style={styles.title}>⚡ Prompt Battle ⚡</h1>
      <div style={styles.buttonContainer}>
        <Link to="/enter" style={{ textDecoration: "none" }}>
          <button
            style={buttonStyle}
            onMouseEnter={(e) => Object.assign(e.currentTarget.style, buttonHover)}
            onMouseLeave={(e) => Object.assign(e.currentTarget.style, buttonStyle)}
          >
            Enter a Room
          </button>
        </Link>
        <Link to="/create" style={{ textDecoration: "none" }}>
          <button
            style={buttonStyle}
            onMouseEnter={(e) => Object.assign(e.currentTarget.style, buttonHover)}
            onMouseLeave={(e) => Object.assign(e.currentTarget.style, buttonStyle)}
          >
            Create a Room
          </button>
        </Link>
      </div>
    </div>
  );
}

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/enter" element={<EnterRoom />} />
        <Route path="/create" element={<CreateRoom />} />
        <Route path="/game" element={<Game />} />
        <Route path="/battle" element={<Battle />} />
        <Route path="/voting" element={<Voting />} />
        <Route path="/leaderboard" element={<LeaderBoard />} />
      </Routes>
    </Router>
  );
}

const styles = {
  container: {
    minHeight: "100vh",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "50px",
    fontFamily: "'Poppins', sans-serif",
    background: "linear-gradient(135deg, #1f1f2e, #2a2a3f)",
    color: "#fff",
    textAlign: "center",
  },
  title: {
    fontSize: "3rem",
    letterSpacing: "2px",
    marginBottom: "20px",
    textShadow: "0 0 10px #00ff9d, 0 0 20px #00ff9d",
  },
  buttonContainer: {
    display: "flex",
    justifyContent: "center",
    gap: "30px",
  },
};

export default App;
