import { useCallback, useEffect, useState } from "react";
import { AuthScreen } from "./components/AuthScreen";
import { Dashboard } from "./components/Dashboard";
import { Toast, type ToastMessage } from "./components/Toast";
import { clearSession, loadSession, saveSession } from "./lib/auth";
import type { Session } from "./types";

export default function App() {
  const [session, setSession] = useState<Session | null>(() => loadSession());
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback((message: Omit<ToastMessage, "id">) => {
    setToast({ ...message, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  function authenticate(nextSession: Session) {
    saveSession(nextSession);
    setSession(nextSession);
    notify({ tone: "success", message: "Welcome to your Daymark." });
  }

  const logout = useCallback(() => {
    clearSession();
    setSession(null);
  }, []);

  return <>
    {session ? <Dashboard session={session} onLogout={logout} notify={notify} /> : <AuthScreen onAuthenticated={authenticate} />}
    {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
  </>;
}
