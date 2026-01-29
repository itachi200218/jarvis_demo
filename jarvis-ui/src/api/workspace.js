import axios from "axios";

const API = axios.create({
  baseURL: "http://127.0.0.1:8000",
});

// ✅ FIX: use SAME token storage as JarvisApp
API.interceptors.request.use((req) => {
  const token = sessionStorage.getItem("jarvis_token");
  if (token) {
    req.headers.Authorization = `Bearer ${token}`;
  }
  return req;
});

// Create workspace
export const createWorkspace = (name) =>
  API.post(`/workspace/create?name=${name}`);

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
