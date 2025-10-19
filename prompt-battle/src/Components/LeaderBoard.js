import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

// Load Poppins font
const loadFont = () => {
  const link = document.createElement("link");
  link.href = "https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700&display=swap";
  link.rel = "stylesheet";
  document.head.appendChild(link);
};
loadFont();

const Leaderboard = () => {
  const navigate = useNavigate();
  const { state } = useLocation();
  const {
    roomId,
    nickname,
    round,
    leaderboard = [],
    tally = [],
  } = state || {};

  const [wsStatus, setWsStatus] = useState("connecting"); // "connecting" | "open" | "closed"
  const wsRef = useRef(null);

  // ✅ Open WS exactly once per mount (and when roomId/nickname changes); cleanup on unmount
  useEffect(() => {
    const url =
      roomId && nickname
        ? `ws://127.0.0.1:8000/ws/rooms/${roomId}/?nickname=${encodeURIComponent(nickname)}`
        : `ws://127.0.0.1:8000/ws/rooms/lobby/`;

    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => {
      setWsStatus("open");
      console.log("✅ Leaderboard WS connected");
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

      console.log("📩 Leaderboard received:", data);

      // Server announces the next round -> go to Battle
      if (data.type === "round_start") {
        console.log("🎮 Round started:", data.data);
        navigate("/battle", {
          state: { roomId, nickname, roundData: data.data },
        });
      }

      // (optional) update UI if server pushes fresh leaderboard/tally
      if (data.type === "round_end_update") {
        // Example shape: { leaderboard, tally, round }
        // You can set local state here if you want live updates without navigation
        // setLocalLeaderboard(data.data.leaderboard ?? []);
        // setLocalTally(data.data.tally ?? []);
      }
    };

    ws.onerror = (err) => console.error("⚠️ Leaderboard WS error:", err);

    ws.onclose = (e) => {
      setWsStatus("closed");
      console.log("❌ Leaderboard WS closed", e.code, e.reason);
    };

    return () => {
      try { ws.close(1000, "Leaderboard unmount"); } catch {}
      wsRef.current = null;
    };
  }, [roomId, nickname, navigate]);

  // Normalize & sort leaderboard rows
  const rows = useMemo(() => {
    const list = Array.isArray(leaderboard) ? leaderboard : [];
    const normalized = list.map((r) => ({
      name: r.nickname ?? String(r.name ?? ""),
      points: Number.isFinite(r.score) ? r.score : Number(r.points ?? 0),
    }));
    normalized.sort((a, b) => b.points - a.points);
    return normalized;
  }, [leaderboard]);

  const maxPoints = useMemo(() => {
    const max = rows.length ? Math.max(...rows.map((r) => r.points)) : 1;
    return Math.max(1, max);
  }, [rows]);

  // Styles
  const containerStyle = {
    minHeight: "100vh",
    padding: "50px 20px",
    fontFamily: "'Poppins', sans-serif",
    background: "linear-gradient(135deg, #1f1f2e, #2a2a3f)",
    color: "#fff",
    textAlign: "center",
    position: "relative",
  };

  const sectionCard = {
    background: "rgba(255, 255, 255, 0.05)",
    backdropFilter: "blur(12px)",
    boxShadow: "0 8px 24px rgba(0,0,0,0.5)",
    borderRadius: "16px",
    padding: "20px",
    margin: "0 auto 24px",
    maxWidth: "900px",
  };

  const cardStyle = {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    margin: "12px 0",
    padding: "16px 24px",
    borderRadius: "16px",
    background: "rgba(255, 255, 255, 0.05)",
    backdropFilter: "blur(12px)",
    boxShadow: "0 8px 24px rgba(0,0,0,0.5)",
    position: "relative",
    overflow: "hidden",
    height: "70px",
    fontWeight: 600,
    cursor: "pointer",
    transition: "all 0.3s ease",
  };

  const progressBar = (points) => ({
    position: "absolute",
    left: 0,
    top: 0,
    height: "100%",
    width: `${(points / maxPoints) * 100}%`,
    background: "linear-gradient(90deg, #00f0ff, #00ff9d, #ff00d4)",
    transition: "width 600ms ease",
    zIndex: 0,
    borderRadius: "16px 0 0 16px",
    filter: "drop-shadow(0 0 8px #00f0ff)",
  });

  const nextButton = {
    position: "fixed",
    bottom: "30px",
    right: "30px",
    padding: "16px 32px",
    fontSize: "16px",
    fontWeight: "600",
    background: "rgba(255,255,255,0.1)",
    color: "#00ff9d",
    border: "2px solid #00ff9d",
    borderRadius: "12px",
    cursor: "pointer",
    boxShadow: "0 0 20px rgba(0,255,157,0.6)",
    backdropFilter: "blur(6px)",
    transition: "all 0.3s ease",
  };

  const nextHover = {
    color: "#fff",
    background: "rgba(0,255,157,0.2)",
    boxShadow: "0 0 40px rgba(0,255,157,0.9)",
    transform: "scale(1.05)",
  };

  return (
    <div style={containerStyle}>
      <h2 style={{ marginBottom: 12, fontSize: "2.5rem", letterSpacing: "2px" }}>
        🏆 Leaderboard {round != null ? `(Round ${round})` : ""} 🏆
      </h2>
      {(roomId || nickname) && (
        <p style={{ opacity: 0.8, marginBottom: 24 }}>
          {roomId ? <span>Room: <strong>{roomId}</strong></span> : null}
          {roomId && nickname ? " • " : null}
          {nickname ? <span>You: <strong>{nickname}</strong></span> : null}
        </p>
      )}
      <p style={{ opacity: 0.7, marginTop: -10 }}>WS status: <strong>{wsStatus}</strong></p>

      {/* Standings */}
      <div style={sectionCard}>
        <h3 style={{ marginBottom: 16 }}>Standings</h3>
        {rows.length === 0 ? (
          <p style={{ opacity: 0.8 }}>No standings provided.</p>
        ) : (
          rows.map((p, index) => (
            <div
              key={`${p.name}-${index}`}
              style={cardStyle}
              onMouseEnter={(e) =>
                Object.assign(e.currentTarget.style, {
                  transform: "scale(1.03)",
                  boxShadow: "0 12px 28px rgba(0,0,0,0.7)",
                })
              }
              onMouseLeave={(e) =>
                Object.assign(e.currentTarget.style, {
                  transform: "scale(1)",
                  boxShadow: "0 8px 24px rgba(0,0,0,0.5)",
                })
              }
            >
              <div style={progressBar(p.points)} />
              <div style={{ display: "flex", justifyContent: "space-between", width: "100%", zIndex: 1 }}>
                <span>
                  {index + 1}. <strong>{p.name}</strong>
                </span>
                <span>{p.points} pts</span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Tally (matches) */}
      <div style={sectionCard}>
        <h3 style={{ marginBottom: 16 }}>Round Tally</h3>
        {!Array.isArray(tally) || tally.length === 0 ? (
          <p style={{ opacity: 0.8 }}>No match results provided.</p>
        ) : (
          <div style={{ display: "grid", gap: 10 }}>
            {tally.map((m) => (
              <div
                key={m.match_id}
                style={{
                  background: "rgba(255,255,255,0.05)",
                  padding: "12px 16px",
                  borderRadius: 12,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <span style={{ opacity: 0.8 }}>Match {m.match_id}</span>
                <span style={{ fontWeight: 600 }}>
                  {m?.a?.nickname} ({m?.a?.votes ?? 0}) vs {m?.b?.nickname} ({m?.b?.votes ?? 0})
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      
    </div>
  );
};

export default Leaderboard;
