import { Routes, Route } from "react-router-dom";

import JarvisApp from "./pages/JarvisApp";
import Login from "./pages/Login";
import Profile from "./pages/profile";

import ChatPage from "./pages/ChatPage";
import ChatDetail from "./pages/ChatDetail";
// import WorkspaceChatAdapter from "./components/WorkspaceChatAdapter";
import WorkspacesPage from "./components/WorkspacesPage";
function App() {
  return (
    <Routes>
      <Route path="/" element={<JarvisApp />} />
      <Route path="/auth" element={<Login />} />
      <Route path="/login" element={<Login />} />
      <Route path="/profile" element={<Profile />} />

      <Route path="/chat" element={<ChatPage />} />
      <Route path="/chat/:chatId" element={<ChatDetail />} />

      {/* 👥 Group Chats */}
      {/* <Route path="/workspaces" element={<WorkspaceChatAdapter />} /> */}
      <Route path="/workspaces" element={<WorkspacesPage />} />
    </Routes>
  );
}

export default App;
