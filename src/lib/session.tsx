"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ConsoleApi } from "./api";
import { IDLE_MS, apiBaseUrl, useMock } from "./config";
import { HttpConsoleApi } from "./http";
import { getMockApi } from "./mock";
import { ApiError, type AdminUser } from "./types";

type ConfirmOpts = { title: string; message: string; confirmLabel?: string; danger?: boolean };

type SessionValue = {
  api: ConsoleApi | null;
  user: AdminUser | null;
  restoring: boolean;
  signedOutReason: string | null;
  serverLabel: string;
  signIn: (login: string, password: string) => Promise<void>;
  signOut: (reason?: string) => Promise<void>;
  touch: () => void;
  handleAuthError: (error: unknown) => void;
  toast: (message: string) => void;
  confirm: (opts: ConfirmOpts) => Promise<boolean>;
};

const SessionContext = createContext<SessionValue | null>(null);

export function errorText(error: unknown) {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return "Something went wrong. Try again.";
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [api, setApi] = useState<ConsoleApi | null>(null);
  const [user, setUser] = useState<AdminUser | null>(null);
  const [restoring, setRestoring] = useState(true);
  const [signedOutReason, setSignedOutReason] = useState<string | null>(null);
  const [toasts, setToasts] = useState<{ id: number; message: string }[]>([]);
  const [ask, setAsk] = useState<(ConfirmOpts & { resolve: (v: boolean) => void }) | null>(null);
  const idle = useRef<number | null>(null);
  const userRef = useRef<AdminUser | null>(null);
  userRef.current = user;

  const toast = useCallback((message: string) => {
    const id = Date.now() + Math.random();
    setToasts((list) => [...list, { id, message }]);
    window.setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), 3800);
  }, []);

  const confirm = useCallback(
    (opts: ConfirmOpts) => new Promise<boolean>((resolve) => setAsk({ ...opts, resolve })),
    [],
  );

  const signOut = useCallback(async (reason?: string) => {
    if (idle.current) window.clearTimeout(idle.current);
    setUser(null);
    setSignedOutReason(reason ?? null);
    await api?.signOut();
  }, [api]);

  const armIdle = useCallback(() => {
    if (idle.current) window.clearTimeout(idle.current);
    idle.current = window.setTimeout(() => {
      void signOut("You were signed out after 30 minutes without activity.");
    }, IDLE_MS);
  }, [signOut]);

  const touch = useCallback(() => {
    if (userRef.current) armIdle();
  }, [armIdle]);

  useEffect(() => {
    const client = useMock ? getMockApi() : new HttpConsoleApi(apiBaseUrl());
    setApi(client);
    client
      .restoreSession()
      .then((u) => {
        setUser(u);
        if (u) armIdle();
      })
      .catch(() => setUser(null))
      .finally(() => setRestoring(false));
    const onActivity = () => {
      if (userRef.current) armIdle();
    };
    window.addEventListener("pointerdown", onActivity);
    window.addEventListener("keydown", onActivity);
    return () => {
      window.removeEventListener("pointerdown", onActivity);
      window.removeEventListener("keydown", onActivity);
      if (idle.current) window.clearTimeout(idle.current);
    };
  }, [armIdle]);

  const signIn = useCallback(
    async (login: string, password: string) => {
      if (!api) throw new Error("Still starting.");
      const next = await api.signIn(login, password);
      setSignedOutReason(null);
      setUser(next);
      armIdle();
    },
    [api, armIdle],
  );

  const handleAuthError = useCallback(
    (error: unknown) => {
      if (error instanceof ApiError && error.isAuth && userRef.current) {
        void signOut("Your session has ended. Please sign in again.");
      }
    },
    [signOut],
  );

  const value = useMemo<SessionValue>(
    () => ({
      api,
      user,
      restoring,
      signedOutReason,
      serverLabel: useMock ? "Sample data" : apiBaseUrl(),
      signIn,
      signOut,
      touch,
      handleAuthError,
      toast,
      confirm,
    }),
    [api, user, restoring, signedOutReason, signIn, signOut, touch, handleAuthError, toast, confirm],
  );

  return (
    <SessionContext.Provider value={value}>
      {children}
      <div className="toasts">
        {toasts.map((t) => (
          <div className="toast" key={t.id}>{t.message}</div>
        ))}
      </div>
      {ask && (
        <div className="modal-back" onClick={() => { ask.resolve(false); setAsk(null); }}>
          <div className="modal" style={{ width: 480 }} onClick={(e) => e.stopPropagation()}>
            <h2>{ask.title}</h2>
            <p>{ask.message}</p>
            <div className="footer-row">
              <button className="btn btn-outline" type="button" onClick={() => { ask.resolve(false); setAsk(null); }}>Cancel</button>
              <button
                className={ask.danger ? "btn btn-danger" : "btn btn-primary"}
                type="button"
                onClick={() => { ask.resolve(true); setAsk(null); }}
              >
                {ask.confirmLabel ?? "Confirm"}
              </button>
            </div>
          </div>
        </div>
      )}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("Session missing");
  return ctx;
}
