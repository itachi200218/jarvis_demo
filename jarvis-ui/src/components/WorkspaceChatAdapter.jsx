import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  sendMessage,
  getMessages,
  inviteMember
} from "../api/workspace";
import "../styles/workspace-chat.css";

export default function WorkspaceChatAdapter({ workspaceId }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");

  // invite state
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviting, setInviting] = useState(false);

  // ✅ typing state (frontend-only)
  const [isTyping, setIsTyping] = useState(false);
  const typingTimeout = useRef(null);

  const bottomRef = useRef(null);
  const navigate = useNavigate();

  /* ============================
     🔁 MESSAGE SYNC (POLLING)
  ============================ */
  useEffect(() => {
    if (!workspaceId) return;

    const loadMessages = async () => {
      try {
        const res = await getMessages(workspaceId);
        setMessages(res.data || []);
      } catch (err) {
        console.error("Failed to load messages", err);
      }
    };

    loadMessages();
    const interval = setInterval(loadMessages, 2000);
    return () => clearInterval(interval);
  }, [workspaceId]);

  /* ============================
     AUTO SCROLL
  ============================ */
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  /* ============================
     SEND MESSAGE
  ============================ */
  const handleSend = async () => {
    if (!text.trim()) return;

    try {
      await sendMessage(workspaceId, text);
      setText("");
      setIsTyping(false);
    } catch (err) {
      console.error("Send failed", err);
    }
  };

  /* ============================
     SEND INVITE
  ============================ */
  const handleInvite = async () => {
    if (!inviteEmail.trim()) return;

    try {
      setInviting(true);
      await inviteMember(workspaceId, inviteEmail);
      alert("Invite sent");
      setInviteEmail("");
    } catch (err) {
      alert("Failed to send invite");
    } finally {
      setInviting(false);
    }
  };

  /* ============================
     HANDLE TYPING (FRONTEND ONLY)
  ============================ */
  const handleTyping = (value) => {
    setText(value);
    setIsTyping(true);

    clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => {
      setIsTyping(false);
    }, 1500);
  };

  return (
    <div className="workspace-chat">

      {/* HEADER */}
      <div className="workspace-chat-header">
        <button className="back-btn" onClick={() => navigate("/")}>
          ← Home
        </button>

        <span className="workspace-title">Workspace Chat</span>

        {/* INVITE */}
        <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
          <input
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            placeholder="Invite by email"
            style={{
              padding: "6px 10px",
              borderRadius: 8,
              border: "1px solid #00d4ff",
              background: "#0f1629",
              color: "#fff"
            }}
          />
          <button
            onClick={handleInvite}
            disabled={inviting}
            className="back-btn"
          >
            {inviting ? "Sending..." : "Invite"}
          </button>
        </div>
      </div>

      {/* CHAT */}
      <div className="workspace-chat-box">
        {messages.map((m) => (
          <div
            key={m._id}
            className={`workspace-message ${
              m.sender === "jarvis" ? "jarvis" : "user"
            }`}
          >
            <b>{m.sender}:</b> {m.content}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* 🔵 TYPING INDICATOR */}
      {isTyping && (
        <div style={{
          padding: "6px 14px",
          fontSize: 13,
          color: "#7dd3ff"
        }}>
          Typing…
        </div>
      )}

      {/* INPUT */}
      <div className="workspace-input">
        <input
          value={text}
          onChange={(e) => handleTyping(e.target.value)}
          placeholder="Type message or @jarvis…"
          onKeyDown={(e) => e.key === "Enter" && handleSend()}
        />
        <button onClick={handleSend}>Send</button>
      </div>
    </div>
  );
}
