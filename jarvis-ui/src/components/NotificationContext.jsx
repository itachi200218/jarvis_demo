import { createContext, useContext, useState } from "react";

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const [notification, setNotification] = useState(null);

  const showNotification = (message, type = "info") => {
    setNotification({ message, type });

    setTimeout(() => {
      setNotification(null);
    }, 3000);
  };

  return (
    <NotificationContext.Provider value={{ showNotification }}>
      {children}

      {notification && (
        <div
          style={{
            position: "fixed",
            top: 20,
            right: 20,
            width: 320,
            background: "#0b0f1a",
            border: "1px solid #00d4ff",
            borderRadius: 12,
            padding: 12,
            zIndex: 10000
          }}
        >
          <h4 style={{ color: "#7dd3ff", marginBottom: 6 }}>
            🔔 Notification
          </h4>

          <div
            style={{
              background: "#0f1629",
              padding: 10,
              borderRadius: 8,
              color: "#e6f1ff",
              fontSize: 14
            }}
          >
            {notification.message}
          </div>
        </div>
      )}
    </NotificationContext.Provider>
  );
}

export function useNotification() {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error(
      "useNotification must be used inside NotificationProvider"
    );
  }
  return ctx;
}
