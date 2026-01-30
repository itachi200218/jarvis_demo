import axios from "axios";

const API = axios.create({
  baseURL: "http://127.0.0.1:8000",
});

// attach token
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

export const createWorkspace = (name) =>
  API.post(`/workspace/create?name=${name}`);

export const getMyWorkspaces = () =>
  API.get("/workspace/my");

export const leaveWorkspace = (workspaceId) =>
  API.post(`/workspace/${workspaceId}/leave`);

/* ============================
   CHAT
============================ */

export const sendMessage = (workspaceId, content) =>
  API.post(`/workspace/${workspaceId}/message`, null, {
    params: { content },
  });

export const getMessages = (workspaceId) =>
  API.get(`/workspace/${workspaceId}/messages`);

/* ============================
   INVITES
============================ */

export const inviteMember = (workspaceId, email) =>
  API.post(`/workspace/${workspaceId}/invite`, null, {
    params: { user_email: email },
  });

export const getInvites = () =>
  API.get("/workspace/invites");

export const acceptInvite = (inviteId) =>
  API.post(`/workspace/invites/${inviteId}/accept`);

export const rejectInvite = (inviteId) =>
  API.post(`/workspace/invites/${inviteId}/reject`);

/* ============================
   TYPING
============================ */

export const sendTyping = (workspaceId) =>
  API.post(`/workspace/${workspaceId}/typing`);

export const getTyping = (workspaceId) =>
  API.get(`/workspace/${workspaceId}/typing`);

/* MEMBERS */
export const getWorkspaceMembers = (workspaceId) =>
  API.get(`/workspace/${workspaceId}/members`);