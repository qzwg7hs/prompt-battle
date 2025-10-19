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

const Voting = () => {
  const navigate = useNavigate();
  const { state } = useLocation();

  // If Battle passed these via navigate(..., { state: { ... } })
  const {
    roomId,
    nickname,
    matches: initialMatches = [],
    round: initialRound = null,
  } = state || {};

  const wsRef = useRef(null);

  const [wsStatus, setWsStatus] = useState("connecting"); // "connecting" | "open" | "closed"
  const [round, setRound] = useState(initialRound);
  const [matches, setMatches] = useState(initialMatches); // [{ match_id, a: {...}|null, b: {...}|null }]
  const [selectedByMatch, setSelectedByMatch] = useState({}); // { [match_id]: submission_id }
  const [submitting, setSubmitting] = useState(false);
  const [waitingForRoundEnd, setWaitingForRoundEnd] = useState(false);

  // Debug: watch state changes
  useEffect(() => {
    console.log("✅ matches state updated:", matches);
  }, [matches]);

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
      // Optionally identify the phase or request a re-sync:
      // ws.send(JSON.stringify({ action: "join_voting", room_id: roomId, nickname }));
      // ws.send(JSON.stringify({ action: "sync_voting" })); // if your backend supports it
    };

    ws.onmessage = async (event) => {
      // 1) normalize to text (Blob-safe)
      let raw = event.data;
      if (raw instanceof Blob) {
        raw = await raw.text();
      }
      console.log("📨 RAW WS:", raw);

      // 2) parse JSON safely
      let msg;
      try {
        msg = JSON.parse(raw);
      } catch {
        console.warn("⚠️ Non-JSON WS frame:", raw);
        return;
      }
      console.log("📩 Parsed WS:", msg);

      // 3) extract matches ONLY if present
      const m = Array.isArray(msg?.data?.matches) ? msg.data.matches : null;

      if (m && m.length) {
        console.log("🔥 matches received (payload):", m);
        setRound(msg.data?.round ?? round ?? null);
        setMatches(m);
        setSelectedByMatch({});
        setSubmitting(false);
        setWaitingForRoundEnd(false);
      }

      // Optional per-vote ack
      if (msg.type === "vote_ack") {
        // handle vote ack if needed
      }

      if (msg.type === "round_end") {
        const nextRound = msg.data?.round ?? null;
        const tally = Array.isArray(msg.data?.tally) ? msg.data.tally : [];
        const leaderboard = Array.isArray(msg.data?.leaderboard) ? msg.data.leaderboard : [];
        navigate("/leaderboard", {
          state: { roomId, nickname, round: nextRound, tally, leaderboard },
        });
      }
    };

    ws.onerror = (e) => {
      console.warn("⚠️ Voting WS error:", e);
    };

    ws.onclose = (e) => {
      setWsStatus("closed");
      console.log("❌ Voting WS closed", e.code, e.reason);
    };

    return () => {
      try {
        ws.close(1000, "Voting unmount");
      } catch {}
      wsRef.current = null;
    };
  }, [roomId, nickname, navigate, round]);

  // Choose one side per match
  const selectSubmission = (matchId, submissionId) => {
    setSelectedByMatch((prev) => ({ ...prev, [matchId]: submissionId }));
  };

  // Submit one vote per match selection
  const handleSubmitVotes = () => {
    if (!matches.length) {
      alert("No matches to vote on yet.");
      return;
    }

    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      alert("Connection not ready yet. Please try again.");
      return;
    }

    // Collect selected submission_ids
    const selectedIds = Object.values(selectedByMatch).filter(Boolean);
    if (!selectedIds.length) {
      alert("Please select at least one submission to vote.");
      return;
    }

    setSubmitting(true);

    // Send votes
    selectedIds.forEach((submission_id) => {
      ws.send(JSON.stringify({ action: "vote", submission_id }));
    });

    // Wait for round_end from server
    setWaitingForRoundEnd(true);
  };

  // Submission card for A/B
  const SubmissionCard = ({ side, matchId, data, isSelected, onSelect }) => {
    const disabled = !data; // null -> no submission on that side
    const border = isSelected ? "3px solid #00ff9d" : "2px solid rgba(255,255,255,0.2)";
    const boxShadow = isSelected ? "0 0 20px #00ff9d" : "0 4px 10px rgba(0,0,0,0.3)";
    const title = data ? `submission_id: ${data.id}` : "No submission";

    return (
      <div
        onClick={() => data && onSelect(matchId, data.id)}
        style={{
          ...styles.submission,
          opacity: disabled ? 0.5 : 1,
          cursor: disabled ? "not-allowed" : "pointer",
          border,
          boxShadow,
        }}
        title={title}
      >
        <div style={{ fontWeight: 700, marginBottom: 8, opacity: 0.9 }}>{side.toUpperCase()}</div>
        {data ? (
          <>
            <img
              src={data.result_url || "https://placehold.co/600x400?text=No+image"}
              alt={`${side} submission`}
              style={styles.image}
            />
            <p style={styles.prompt}>{data.prompt || "(no prompt provided)"}</p>
            <div style={{ opacity: 0.8, fontSize: 12 }}>Votes: {data.votes ?? 0}</div>
          </>
        ) : (
          <div style={styles.placeholder}>No submission</div>
        )}
      </div>
    );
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
        <h2>Voting {round != null ? `(Round ${round})` : ""}</h2>
        <p style={{ opacity: 0.8, marginTop: -10 }}>
          WS status: <strong>{wsStatus}</strong>
        </p>

        {!matches.length ? (
          <p style={{ opacity: 0.85 }}>Waiting for matches…</p>
        ) : (
          <div style={styles.matchesGrid}>
            {matches.map((m) => {
              const selectedId = selectedByMatch[m.match_id];
              return (
                <div key={m.match_id} style={styles.matchCard}>
                  <div style={styles.matchHeader}>
                    <span>Match {m.match_id}</span>
                  </div>
                  <div style={styles.pairRow}>
                    <SubmissionCard
                      side="a"
                      matchId={m.match_id}
                      data={m.a} // may be null
                      isSelected={selectedId === m?.a?.id}
                      onSelect={selectSubmission}
                    />
                    <SubmissionCard
                      side="b"
                      matchId={m.match_id}
                      data={m.b} // may be null
                      isSelected={selectedId === m?.b?.id}
                      onSelect={selectSubmission}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <button
          onClick={handleSubmitVotes}
          style={styles.nextButton}
          onMouseEnter={(e) => Object.assign(e.currentTarget.style, styles.nextHover)}
          onMouseLeave={(e) => Object.assign(e.currentTarget.style, styles.nextButton)}
          disabled={submitting || wsStatus !== "open" || !matches.length}
          title={
            wsStatus !== "open"
              ? "Waiting for connection..."
              : !matches.length
              ? "No matches yet"
              : "Submit your votes"
          }
        >
          {submitting ? "Submitting…" : "Submit Votes"}
        </button>

        {waitingForRoundEnd && (
          <p style={{ marginTop: 10, opacity: 0.85 }}>
            Votes submitted. Waiting for other players… The round will end automatically.
          </p>
        )}
      </div>
    </div>
  );
};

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
    gap: "24px",
    width: "100%",
    maxWidth: "1000px",
    color: "#fff",
    textAlign: "center",
  },
  matchesGrid: {
    display: "grid",
    gridTemplateColumns: "1fr",
    gap: "20px",
  },
  matchCard: {
    background: "rgba(255,255,255,0.05)",
    borderRadius: 16,
    padding: 16,
  },
  matchHeader: {
    textAlign: "left",
    fontWeight: 700,
    marginBottom: 10,
    opacity: 0.9,
  },
  pairRow: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 16,
  },
  submission: {
    borderRadius: "12px",
    padding: "10px",
    transition: "all 0.3s ease",
    background: "rgba(255,255,255,0.05)",
    textAlign: "center",
    minHeight: 280,
  },
  image: {
    width: "100%",
    borderRadius: "12px",
    marginBottom: "10px",
    objectFit: "cover",
    maxHeight: 220,
  },
  prompt: {
    fontSize: "0.95rem",
    color: "#fff",
    marginBottom: 6,
  },
  placeholder: {
    width: "100%",
    height: 220,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    background: "rgba(255,255,255,0.08)",
    fontStyle: "italic",
    opacity: 0.9,
  },
  nextButton: {
    padding: "12px 25px",
    fontSize: "1.1rem",
    borderRadius: "12px",
    border: "2px solid #00ff9d",
    background: "rgba(255,255,255,0.1)",
    color: "#00ff9d",
    cursor: "pointer",
    fontWeight: 600,
    boxShadow: "0 0 20px rgba(0,255,157,0.5)",
    transition: "all 0.3s ease",
    marginTop: "10px",
  },
  nextHover: {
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
};

export default Voting;
