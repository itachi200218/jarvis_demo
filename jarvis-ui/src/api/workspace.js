import axios from "axios";

const API = axios.create({
  baseURL: "http://127.0.0.1:8000",
});

// ✅ SAME token storage
API.interceptors.request.use((req) => {
  const token = sessionStorage.getItem("jarvis_token");
  if (token) {
    req.headers.Authorization = `Bearer ${token}`;
  }
  return req;
});

/* ============================
   WORKSPACE
============================ */

// Create workspace
export const createWorkspace = (name) =>
  API.post(`/workspace/create?name=${name}`);

/* ============================
   CHAT
============================ */

// Send message
export const sendMessage = (workspaceId, content) =>
  API.post(
    `/workspace/${workspaceId}/message`,
    null,
    { params: { content } }
  );

// Get messages
export const getMessages = (workspaceId) =>
  API.get(`/workspace/${workspaceId}/messages`);

/* ============================
   INVITES (NEW FLOW)
============================ */

// 🔔 Send invite (ADMIN only)
export const inviteMember = (workspaceId, email) =>
  API.post(
    `/workspace/${workspaceId}/invite`,
    null,
    { params: { user_email: email } }
  );

// 🔔 Get my invites (notifications)
export const getInvites = () =>
  API.get("/workspace/invites");

// ✅ Accept invite
export const acceptInvite = (inviteId) =>
  API.post(`/workspace/invites/${inviteId}/accept`);

// ❌ Reject invite
export const rejectInvite = (inviteId) =>
  API.post(`/workspace/invites/${inviteId}/reject`);
