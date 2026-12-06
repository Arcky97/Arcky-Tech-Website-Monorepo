"use client";
import { ROUTES as routes } from "@/config/routes";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react"
import { CookieBanner, CookieConsentProvider, Footer, MainLayoutWrapper, MainRefContext } from "ui";
import QueryClientWrapper from "./QueryClientLayout";
import SmallScreenError from "@/components/SmallScreen";
import DashboardNav from "@/components/DashboardNav";

type AuthStatus =
  | "checking"
  | "signed-out"
  | "signed-in"
  | "logging-in"
  | "logging-out";

export type SessionUser = {
  youtube?: {
    channelId?: string;
  } | null;
};

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const mainRef = useRef<HTMLElement | null>(null);
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [authStatus, setAuthStatus] = useState<AuthStatus>("checking");
  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null);
  const [googleAuthStatus, setGoogleAuthStatus] = useState<AuthStatus>("checking");
  const [googleAccountId, setGoogleAccountId] = useState<string | null>(null); 
  const [googleAuthError, setGoogleAuthError] = useState<string | null>(null);

  const isYoutubeRoute =
    pathname === "/youtube" || pathname.startsWith("/youtube/");

  const isFinanceRoute = 
    pathname === "/finance" || pathname.startsWith("/finance/");

  // Youtube Auth check
  useEffect(() => {
    if (!isYoutubeRoute) return;
    async function loadSession() {
      try {
        const response = await fetch("/api/auth/youtube/me");

        if (!response.ok) {
          setAuthStatus("signed-out");
          return;
        }

        const data = await response.json() as { user?: SessionUser };
        setSessionUser(data.user ?? null);
        setAuthStatus("signed-in");
      } catch (error) {
        setAuthStatus("signed-out");
        console.log(error);
      }
    }

    loadSession();
  }, [isYoutubeRoute]);

  // Finance Auth check
  useEffect(() => {
    if (!isFinanceRoute) return;

    let cancelled = false;

    async function loadGoogleSession() {
      try {
        const response = await fetch("/api/auth/google/me", {
          cache: "no-store"
        });

        if (response.status === 401) {
          if (!cancelled) {
            setGoogleAccountId(null);
            setGoogleAuthStatus("signed-out");
          }
          return;
        }

        if (!response.ok) {
          throw new Error("Unable to load Google session.");
        }

        const data = await response.json() as {
          user?: { publicId?: string };
        };

        const id = data.user?.publicId;

        if (!id || !/^[a-f0-9]{32}$/.test(id)) {
          throw new Error("Google session returned an invalid account ID.");
        }

        if (!cancelled) {
          setGoogleAccountId(id);
          setGoogleAuthStatus("signed-in");
        }
      } catch (error) {
        console.error(error);

        if (!cancelled) {
          setGoogleAuthError("Unable to check your Google session.");
        }
      }
    }

    loadGoogleSession();

    return () => {
      cancelled = true;
    };
  }, [isFinanceRoute]);

  const channelId = sessionUser?.youtube?.channelId;
  const lastRefreshCheck = useRef(0);

  // Youtube Sync handler
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!isYoutubeRoute) return;
    if (authStatus !== "signed-in" || !channelId) return;

    // The server only queues a job when stored data predates today, so repeated checks are cheap.
    async function refreshIfStale() {
      if (Date.now() - lastRefreshCheck.current < 5 * 60 * 1000) return;
      lastRefreshCheck.current = Date.now();

      try {
        const response = await fetch("/api/youtube/sync/refresh", { method: "POST" });
        if (!response.ok) return;

        const data = await response.json() as { jobId?: string | null };
        if (data.jobId) {
          router.replace(`/youtube/${channelId}/home?initialSyncJobId=${encodeURIComponent(data.jobId)}`);
        }
      } catch (error) {
        console.log(error);
      }
    }

    function handleVisibility() {
      if (document.visibilityState === "visible") refreshIfStale();
    }

    refreshIfStale();
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [authStatus, channelId, isYoutubeRoute, router]);


  useEffect(() => {
    if (
      pathname === "/access-denied" ||
      pathname === "/coming-soon"
    ) {
      return;
    }

    const pathParts = pathname.split("/").filter(Boolean);

    if (isFinanceRoute) {
      if (googleAuthStatus === "checking" || googleAuthError) return;

      if (googleAuthStatus === "signed-out" || !googleAccountId) {
        if (pathParts.length !== 1) router.replace("/finance");
        return;
      }

      if (pathParts.length === 1) {
        router.replace(`/finance/${googleAccountId}/home`);
        return;
      }

      if (pathParts[1] !== googleAccountId) {
        router.replace(
          `/access-denied?redirect=${encodeURIComponent(
            `/finance/${googleAccountId}/home`
          )}`
        );
        return;
      }

      if (pathParts.length === 2) {
        router.replace(`/finance/${googleAccountId}/home`);
      }

      return;
    }

    if (isYoutubeRoute) {
      if (authStatus === "checking") return;

      if (authStatus === "signed-out" || !channelId) {
        if (pathParts.length !== 1) router.replace("/youtube");
        return;
      }

      if (pathParts.length === 1) {
        const jobId = searchParams.get("initialSyncJobId");
        const query = jobId
          ? `?initialSyncJobId=${encodeURIComponent(jobId)}`
          : "";

        router.replace(`/youtube/${channelId}/home${query}`);
        return;
      }

      if (pathParts[1] !== channelId) {
        router.replace(
          `/access-denied?redirect=${encodeURIComponent(
            `/youtube/${channelId}/home`
          )}`
        );
        return;
      }

      if (pathParts.length === 2) {
        router.replace(`/youtube/${channelId}/home`);
      }

      return;
    }
  }, [
    authStatus, 
    channelId, 
    googleAccountId,
    googleAuthError,
    googleAuthStatus,
    isYoutubeRoute,
    isFinanceRoute,
    pathname, 
    router, 
    searchParams
  ]);

  function handleLogin() {
    setAuthStatus("logging-in");

    // full navigation required: server route redirects to the external OAuth provider
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/api/auth/youtube/login?redirect=/youtube");
  }

  function handleChangeAccount() {
    setAuthStatus("logging-in");

    // full navigation required: server route redirects to the external OAuth provider
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/api/auth/youtube/login?redirect=/youtube&account=change");
  }

  async function handleLogout() {
    setAuthStatus("logging-out");

    try {
      const response = await fetch("/api/auth/youtube/logout", {
        method: "POST",
        credentials: "include"
      });

      if (!response.ok) {
        throw new Error("Logout failed");
      }

      setAuthStatus("signed-out");
      // full reload required to clear all client-side session state
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/youtube");
    } catch {
      setAuthStatus("signed-in");
    }
  }

  function handleGoogleLogin() {
    setGoogleAuthStatus("logging-in");
    window.location.assign("/api/auth/google/login")
  }

  async function handleGoogleLogout() {
    setGoogleAuthStatus("logging-out");

    try {
      const response = await fetch("/api/auth/google/logout", {
        method: "POST",
        credentials: "include"
      });

      if (!response.ok) {
        throw new Error("Google logout failed.");
      }

      window.location.assign("/finance");
    } catch (error) {
      console.error(error);
      setGoogleAuthStatus("signed-in");
      setGoogleAuthError("Unable to sign out. Please try again.");
    }
  }

  return (
    <CookieConsentProvider>
      <QueryClientWrapper>
        <MainRefContext.Provider value={mainRef}>
          <MainLayoutWrapper
            navbar={{
              variant: "dashboard",
              enableShrink: false,
              routes,
              auth: isFinanceRoute 
                ? {
                    status: googleAuthStatus,
                    onLogin: handleGoogleLogin,
                    onLogout: handleGoogleLogout
                  } 
                : isYoutubeRoute 
                  ? {
                      status: authStatus,
                      onLogin: handleLogin,
                      onLogout: handleLogout,
                      onChangeAccount: handleChangeAccount
                    }
                  : undefined
            }}
          >
            <div className="relative flex min-h-[calc(100dvh-48px)]">
              <CookieBanner/>
              <main
                ref={mainRef}
                className="flex min-w-0 flex-1 flex-col bg-gray-900"
              >
                {!isFinanceRoute && sessionUser && (
                  <DashboardNav user={sessionUser}/>
                )}
                <div className="hidden lg:block flex-1 px-2">
                  {children}
                </div>
                <div className="lg:hidden flex-1 px-2">
                  <SmallScreenError/>
                </div>
                <Footer />
              </main>
            </div>
          </MainLayoutWrapper>
        </MainRefContext.Provider>
      </QueryClientWrapper>
    </CookieConsentProvider>
  )
}