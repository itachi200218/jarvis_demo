import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { sendMessage, getMessages } from "../api/workspace";
import "../styles/workspace-chat.css";

export default function WorkspaceChatAdapter({ workspaceId }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const bottomRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!workspaceId) return;

    getMessages(workspaceId).then((res) => {
      setMessages(res.data || []);
    });
  }, [workspaceId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    if (!text.trim()) return;

    await sendMessage(workspaceId, text);
    setText("");

    const res = await getMessages(workspaceId);
    setMessages(res.data || []);
  };

  return (
    <div className="workspace-chat">

      {/* HEADER */}
      <div className="workspace-chat-header">
        <button className="back-btn" onClick={() => navigate("/")}>
          ← Home
        </button>
        <span className="workspace-title">Workspace Chat</span>
      </div>

      {/* CHAT */}
      <div className="workspace-chat-box">
        {messages.map((m, i) => (
          <div
            key={i}
            className={`workspace-message ${
              m.sender === "jarvis" ? "jarvis" : "user"
            }`}
          >
            <b>{m.sender}:</b>
            {m.content}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* INPUT */}
      <div className="workspace-input">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type message or @jarvis…"
          onKeyDown={(e) => e.key === "Enter" && handleSend()}
        />
        <button onClick={handleSend}>Send</button>
      </div>
    </div>
  );
}
