import { useState } from "react";
import { createWorkspace } from "../api/workspace";
import WorkspaceChatAdapter from "./WorkspaceChatAdapter";

export default function WorkspacesPage() {
  const [workspaceId, setWorkspaceId] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleCreate = async () => {
    try {
      setLoading(true);
      const res = await createWorkspace("My Workspace");
      setWorkspaceId(res.data.workspace_id);
    } catch (err) {
      alert("Please login to create workspace");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: 20 }}>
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
