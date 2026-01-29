import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  sendMessage,
  getMessages,
  inviteMember,
  sendTyping,
  getTyping,
} from "../api/workspace";
import "../styles/workspace-chat.css";

export default function WorkspaceChatAdapter({ workspaceId }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviting, setInviting] = useState(false);

  const [typingUser, setTypingUser] = useState(null);

  const bottomRef = useRef(null);
  const typingCooldown = useRef(false);
  const navigate = useNavigate();

  // 🔑 current logged in user
  const myEmail = sessionStorage.getItem("user_email");
// STATE
const [typingUsers, setTypingUsers] = useState([]);
  /* ============================
     MESSAGE POLLING
  ============================ */
  useEffect(() => {
    if (!workspaceId) return;

    const loadMessages = async () => {
      const res = await getMessages(workspaceId);
      setMessages(res.data || []);
    };

    loadMessages();
    const interval = setInterval(loadMessages, 2000);
    return () => clearInterval(interval);
  }, [workspaceId]);

  /* ============================
     TYPING POLLING
  ============================ */
  useEffect(() => {
    if (!workspaceId) return;

    const interval = setInterval(async () => {
      const res = await getTyping(workspaceId);
      setTypingUser(res.data?.user || null);
    }, 1000);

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
    await sendMessage(workspaceId, text);
    setText("");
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
    } finally {
      setInviting(false);
    }
  };

  /* ============================
     HANDLE TYPING (🔥 FIXED)
  ============================ */
  const handleTyping = (value) => {
    setText(value);

    // throttle typing signal
    if (!typingCooldown.current) {
      sendTyping(workspaceId);
      typingCooldown.current = true;

      setTimeout(() => {
        typingCooldown.current = false;
      }, 1000);
    }
  };

  return (
    <div className="workspace-chat">

      {/* HEADER */}
      <div className="workspace-chat-header">
        <button className="back-btn" onClick={() => navigate("/")}>
          ← Home
        </button>

        <span className="workspace-title">Workspace Chat</span>

        <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
          <input
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            placeholder="Invite by email"
          />
          <button onClick={handleInvite} disabled={inviting}>
            Invite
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

      {/* 🔵 TYPING INDICATOR (CRITICAL FIX) */}
      {typingUser && typingUser !== myEmail && (
        <div style={{ padding: "6px 12px", fontSize: 13, color: "#7dd3ff" }}>
          {typingUser} is typing…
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
