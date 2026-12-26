"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

type AuthStatus = "checking" | "signed-out" | "signed-in" | "logging-in" | "logging-out";

export function useGoogleAuth() {
  const pathname = usePathname();
  const router = useRouter();
  const lng = pathname.split("/").filter(Boolean)[0] ?? "en-GB";

  const [status, setStatus] = useState<AuthStatus>("checking");
  const [publicId, setPublicId] = useState<string | null>(null);

  const loadSession = useCallback(async () => {
    try {
      const response = await fetch("/api/auth/google/me", { cache: "no-store" });

      if (response.status === 401) {
        setPublicId(null);
        setStatus("signed-out");
        return;
      }

      if (!response.ok) throw new Error("Unable to load Google session");

      const data = await response.json() as { user?: { publicId?: string } };
      setPublicId(data.user?.publicId ?? null);
      setStatus("signed-in");
    } catch (error) {
      setPublicId(null);
      setStatus("signed-out");
    }
  }, []);

  useEffect(() => {
    void loadSession();
  }, [loadSession]);

  const login = useCallback(() => {
    setStatus("logging-in");
    window.location.assign(`/api/auth/google/login?lng=${encodeURIComponent(lng)}`);
  }, [lng]);

  const logout = useCallback(async () => {
    setStatus("logging-out");
    try {
      await fetch("/api/auth/google/logout", { method: "POST", credentials: "include" });
      setPublicId(null);
      setStatus("signed-out");
      router.refresh();
    } catch (error) {
      setStatus("signed-in");
    }
  }, [router]);

  return { status, publicId, login, logout };
}