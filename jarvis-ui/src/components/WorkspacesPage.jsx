import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  createWorkspace,
  getMyWorkspaces,
} from "../api/workspace";
import WorkspaceChatAdapter from "./WorkspaceChatAdapter";
import InviteNotifications from "./InviteNotifications";

export default function WorkspacesPage() {
  const [workspaceId, setWorkspaceId] = useState(null);
  const [workspaces, setWorkspaces] = useState([]);
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  /* ============================
     LOAD MY WORKSPACES
  ============================ */
  const loadWorkspaces = async () => {
    try {
      const res = await getMyWorkspaces();
      setWorkspaces(res.data || []);
    } catch {
      setWorkspaces([]);
    }
  };

  /* ============================
     AUTO REFRESH WORKSPACES ✅
  ============================ */
  useEffect(() => {
    loadWorkspaces(); // initial load

    const interval = setInterval(() => {
      loadWorkspaces();
    }, 1000); // every 3 seconds

    return () => clearInterval(interval);
  }, []);

  /* ============================
     CREATE WORKSPACE
  ============================ */
  const handleCreate = async () => {
    setLoading(true);
    const res = await createWorkspace("My Workspace");
    setWorkspaceId(res.data.workspace_id);
    setLoading(false);
    loadWorkspaces();
  };

  return (
    <div style={{ padding: 20 }}>

      {/* 🔔 INVITES */}
      <InviteNotifications
        onJoin={(id) => {
          setWorkspaceId(id);
          loadWorkspaces();
        }}
      />

      {/* 🏠 HOME BUTTON */}
      {!workspaceId && (
        <div style={{ marginBottom: 12 }}>
          <button className="back-btn" onClick={() => navigate("/")}>
            🏠 Home
          </button>
        </div>
      )}

      {/* 👥 WORKSPACE LIST */}
      {!workspaceId && (
        <>
          <h2>👥 My Workspaces</h2>

          {workspaces.map((ws) => (
            <div
              key={ws._id}
              onClick={() => setWorkspaceId(ws._id)}
              style={{
                padding: 12,
                marginBottom: 8,
                background: "#0f1629",
                borderRadius: 8,
                cursor: "pointer",
              }}
            >
              <b>{ws.name}</b>
              <span style={{ marginLeft: 10, opacity: 0.7 }}>
                ({ws.members_count} members)
              </span>
            </div>
          ))}

          <button onClick={handleCreate} disabled={loading}>
            {loading ? "Creating..." : "+ Create Workspace"}
          </button>
        </>
      )}

      {/* 💬 CHAT */}
      {workspaceId && (
        <WorkspaceChatAdapter
          workspaceId={workspaceId}
          onBack={() => setWorkspaceId(null)}
        />
      )}
    </div>
  );
}
