"use client";

import { createContext, useContext, type ReactNode } from "react";
import { useGoogleAuth } from "@/hooks/useGoogleAuth";

type GoogleAuthValue = ReturnType<typeof useGoogleAuth>;

const googleAuthContext = createContext<GoogleAuthValue | null>(null);

export function GoogleAuthProvider({ children }: { children: ReactNode }) {
  const auth = useGoogleAuth();

  return (
    <googleAuthContext.Provider value={auth}>
      {children}
    </googleAuthContext.Provider>
  );
}

export function useGoogleAuthContext() {
  const context = useContext(googleAuthContext);

  if (!context) {
    throw new Error("useGoogleAuthContext must be used within GoogleAuthProvider.");
  }

  return context;
}