import { useEffect, useState } from "react";
import { createWorkspace } from "../api/workspace";
import WorkspaceChatAdapter from "./WorkspaceChatAdapter";
import InviteNotifications from "./InviteNotifications";

export default function WorkspacesPage() {
  const [workspaceId, setWorkspaceId] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("active_workspace");
    if (saved) setWorkspaceId(saved);
  }, []);

  const handleCreate = async () => {
    setLoading(true);
    const res = await createWorkspace("My Workspace");
    setWorkspaceId(res.data.workspace_id);
    localStorage.setItem("active_workspace", res.data.workspace_id);
    setLoading(false);
  };

  return (
    <div style={{ padding: 20 }}>
      <InviteNotifications
        onJoin={(id) => {
          setWorkspaceId(id);
          localStorage.setItem("active_workspace", id);
        }}
      />

      <h2>👥 Group Chats</h2>

      {!workspaceId && (
        <button onClick={handleCreate} disabled={loading}>
          {loading ? "Creating..." : "+ Create Workspace"}
        </button>
      )}

      {workspaceId && <WorkspaceChatAdapter workspaceId={workspaceId} />}
    </div>
  );
}
