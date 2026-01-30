import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  sendMessage,
  getMessages,
  inviteMember,
  sendTyping,
  getTyping,
  leaveWorkspace,
  getWorkspaceMembers,
} from "../api/workspace";
import LeaveWorkspaceNotification from "./LeaveWorkspaceNotification";
import "../styles/workspace-chat.css";
import "../styles/workspace-members.css";
import { useNotification } from "../components/NotificationContext";

export default function WorkspaceChatAdapter({ workspaceId, onBack }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviting, setInviting] = useState(false);
  const [typingUser, setTypingUser] = useState(null);

  const [members, setMembers] = useState([]);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);

  const bottomRef = useRef(null);
  const typingCooldown = useRef(false);
  const isNearBottom = useRef(true);

  const navigate = useNavigate();
  const myEmail = sessionStorage.getItem("user_email");
const { showNotification } = useNotification();
const loadMembers = async () => {
  if (!workspaceId) return;

  try {
    const res = await getWorkspaceMembers(workspaceId);
    setMembers(res.data || []);
  } catch {
    setMembers([]);
  }
};

  /* ============================
     LOAD MESSAGES
  ============================ */
  useEffect(() => {
    loadMembers();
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
    if (isNearBottom.current) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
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
     INVITE
  ============================ */
const handleInvite = async () => {
  if (!inviteEmail.trim()) return;

  try {
    setInviting(true);
    await inviteMember(workspaceId, inviteEmail);
    showNotification("Invite sent successfully", "success");
    loadMembers();
    setInviteEmail("");
  } catch (err) {
    const message =
      err?.response?.data?.detail ||
      err?.message ||
      "Invite failed";

    showNotification(message, "error");
  } finally {
    setInviting(false);
  }
};

  /* ============================
     CONFIRM LEAVE
  ============================ */
  const confirmLeave = async () => {
    await leaveWorkspace(workspaceId);
    setShowLeaveConfirm(false);
    onBack();
  };

  /* ============================
     TYPING
  ============================ */
  const handleTyping = (value) => {
    setText(value);
    if (!typingCooldown.current) {
      sendTyping(workspaceId);
      typingCooldown.current = true;
      setTimeout(() => (typingCooldown.current = false), 1000);
    }
  };
/* ============================
   MEMBERS AUTO REFRESH (FIX)
============================ */
useEffect(() => {
  if (!workspaceId) return;

  loadMembers(); // initial load

  const interval = setInterval(() => {
    loadMembers();
  }, 1000); // every 3 seconds

  return () => clearInterval(interval);
}, [workspaceId]);


  return (
    <div className="workspace-chat">

      {/* 🔔 LEAVE CONFIRM */}
      <LeaveWorkspaceNotification
        visible={showLeaveConfirm}
        onConfirm={confirmLeave}
        onCancel={() => setShowLeaveConfirm(false)}
      />

      {/* HEADER */}
      <div className="workspace-chat-header">
        <button className="back-btn" onClick={() => navigate("/")}>🏠 Home</button>
        <button className="back-btn" onClick={onBack}>👥 My Workspaces</button>
        <button className="back-btn" onClick={() => setShowLeaveConfirm(true)}>🚪 Leave</button>

        <span className="workspace-title">Workspace Chat</span>

        <div className="invite-wrapper">
          <input
            className="invite-input"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            placeholder="Enter email to invite"
          />
          <button className="invite-btn" onClick={handleInvite} disabled={inviting}>
            Invite
          </button>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>

        {/* LEFT MEMBERS PANEL */}
        <div className="workspace-members">
          <h4>Members</h4>

          {members.length === 0 && (
            <div style={{ opacity: 0.6, fontSize: 13 }}>
              No members found
            </div>
          )}

         {members.map((m) => (
  <div
    key={m._id}
    className="workspace-member"
onClick={() =>
  navigate(`/profile/${encodeURIComponent(m.email || m._id)}`)
}

  >
    <div className="avatar">
      {m.name?.charAt(0)?.toUpperCase() || "?"}
    </div>

    <div>
      <div className="name">
        {m.name.charAt(0).toUpperCase() + m.name.slice(1)}
      </div>
    </div>
  </div>
))}

        </div>

        {/* CHAT AREA */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
          <div
            className="workspace-chat-box"
            onScroll={(e) => {
              const el = e.target;
              isNearBottom.current =
                el.scrollHeight - el.scrollTop - el.clientHeight < 100;
            }}
          >
            {messages.map((m) => (
              <div
                key={m._id}
                className={`workspace-message ${m.sender === "jarvis" ? "jarvis" : "user"}`}
              >
                <b>{m.sender}:</b> {m.content}
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          {typingUser && typingUser !== myEmail && (
            <div style={{ padding: "6px 12px", fontSize: 13, color: "#7dd3ff" }}>
              {typingUser} is typing…
            </div>
          )}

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
      </div>
    </div>
  );
}
