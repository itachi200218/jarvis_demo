import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { JarvisCodeBlock } from "../components/JarvisCodeBlock.jsx";

const API_URL = "http://127.0.0.1:8000/command";

function JarvisPopup({
  id,
  chatId,
  messages: initialMessages,
  onClose,
  onMinimize,
  minimized,
}) {
  const popupRef = useRef(null);

  // 🧠 PER-WINDOW STATE
  const [messages, setMessages] = useState(initialMessages || []);
  const [input, setInput] = useState("");

  // 🪟 WINDOW STATE
  const [pos, setPos] = useState({
    x: 120 + Math.random() * 80,
    y: 80 + Math.random() * 60,
  });
  const [dragging, setDragging] = useState(false);
  const [zIndex, setZIndex] = useState(1000);

  const offsetRef = useRef({ x: 0, y: 0 });

  // ===== START DRAG =====
  const startDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();

    const rect = popupRef.current.getBoundingClientRect();
    offsetRef.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };

    setDragging(true);
    setZIndex(Date.now());
  };

  // ===== MOVE + STOP =====
  useEffect(() => {
    const move = (e) => {
      if (!dragging) return;

      setPos({
        x: e.clientX - offsetRef.current.x,
        y: e.clientY - offsetRef.current.y,
      });
    };

    const up = () => setDragging(false);

    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);

    return () => {
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", up);
    };
  }, [dragging]);

  // ===== SEND MESSAGE =====
  const sendMessage = async () => {
    if (!input.trim()) return;

    const userMsg = { role: "user", text: input };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");

    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          command: input,
          chat_id: chatId,
        }),
      });

      const data = await res.json();

      setMessages((prev) => [
        ...prev,
        { role: "jarvis", text: data.reply },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "jarvis", text: "⚠️ Error contacting Jarvis" },
      ]);
    }
  };

  return (
    <div
      ref={popupRef}
      className="jarvis-popup"
      style={{
        position: "fixed",
        left: pos.x,
        top: pos.y,
        zIndex,
        userSelect: "none",
        display: minimized ? "none" : "block",
      }}
    >
      {/* HEADER */}
      <div
        className="jarvis-popup-header"
        onMouseDown={startDrag}
        style={{
          cursor: "grab",
          display: "flex",
          justifyContent: "space-between",
        }}
      >
        <span>JARVIS</span>

        <div className="window-controls">
          <button onClick={() => onMinimize(id)} style={{ marginRight: "6px" }}>
            —
          </button>
          <button onClick={() => onClose(id)}>✕</button>
        </div>
      </div>

      {/* CHAT CONTENT */}
      <div className="jarvis-popup-content">
        {messages.map((m, i) => (
          <div key={i} className={`popup-msg ${m.role}`}>
            <ReactMarkdown
              components={{
                pre({ children }) {
                  return <>{children}</>;
                },
                code({ inline, children }) {
                  if (inline) return <code>{children}</code>;
                  return (
                    <JarvisCodeBlock>
                      {String(children).trim()}
                    </JarvisCodeBlock>
                  );
                },
              }}
            >
              {m.text}
            </ReactMarkdown>
          </div>
        ))}
      </div>

      {/* INPUT BOX */}
      <div className="popup-input">
        <input
          type="text"
          placeholder="Ask Jarvis…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && sendMessage()}
        />
        <button onClick={sendMessage}>SEND</button>
      </div>
    </div>
  );
}

export default JarvisPopup;
