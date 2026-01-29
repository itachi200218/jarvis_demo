import { useState, useEffect } from "react";
import { createWorkspace } from "../api/workspace";
import WorkspaceChatAdapter from "./WorkspaceChatAdapter";
import InviteNotifications from "./InviteNotifications";

export default function WorkspacesPage() {
  const [workspaceId, setWorkspaceId] = useState(null);
  const [loading, setLoading] = useState(false);

  // ✅ RESTORE workspace after refresh
  useEffect(() => {
    const savedWorkspace = localStorage.getItem("active_workspace");
    if (savedWorkspace) {
      setWorkspaceId(savedWorkspace);
    }
  }, []);

  const handleCreate = async () => {
    try {
      setLoading(true);
      const res = await createWorkspace("My Workspace");

      // ✅ SAVE workspace
      setWorkspaceId(res.data.workspace_id);
      localStorage.setItem("active_workspace", res.data.workspace_id);
    } catch (err) {
      alert("Please login to create workspace");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: 20 }}>

      {/* 🔔 INVITE NOTIFICATIONS */}
      <InviteNotifications
        onJoin={(id) => {
          setWorkspaceId(id);
          localStorage.setItem("active_workspace", id); // ✅ SAVE on accept
        }}
      />

      <h2>👥 Group Chats</h2>

      {!workspaceId && (
        <button onClick={handleCreate} disabled={loading}>
          {loading ? "Creating..." : "+ Create Workspace"}
        </button>
      )}

      {workspaceId && (
        <WorkspaceChatAdapter workspaceId={workspaceId} />
      )}
    </div>
  );
}
