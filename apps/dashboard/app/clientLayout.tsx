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
    let cancelled = false;
    let requestId = 0;

    async function loadSession() {
      const currentRequest = ++requestId;
      try {
        const response = await fetch("/api/auth/youtube/me");
        if (cancelled || currentRequest !== requestId) return;

        if (!response.ok) {
          setSessionUser(null);
          setAuthStatus("signed-out");
          return;
        }

        const data = await response.json() as { user?: SessionUser };
        if (cancelled || currentRequest !== requestId) return;
        setSessionUser(data.user ?? null);
        setAuthStatus("signed-in");
      } catch (error) {
        if (cancelled || currentRequest !== requestId) return;
        setSessionUser(null);
        setAuthStatus("signed-out");
        console.log(error);
      }
    }

    function handlePageShow(event: PageTransitionEvent) {
      if (!event.persisted) return;
      setAuthStatus("checking");
      void loadSession();
    }

    loadSession();
    window.addEventListener("pageshow", handlePageShow);

    return () => {
      cancelled = true;
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, [isYoutubeRoute]);

  // Finance Auth check
  useEffect(() => {
    if (!isFinanceRoute) return;

    let cancelled = false;
    let requestId = 0;

    if (pathname === "/finance/test") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setGoogleAuthStatus("signed-in");
      return;
    }

    async function loadGoogleSession() {
      const currentRequest = ++requestId;
      try {
        const response = await fetch("/api/auth/google/me", {
          cache: "no-store"
        });
        if (cancelled || currentRequest !== requestId) return;

        if (response.status === 401) {
          setGoogleAccountId(null);
          setGoogleAuthError(null);
          setGoogleAuthStatus("signed-out");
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

        if (!cancelled && currentRequest === requestId) {
          setGoogleAccountId(id);
          setGoogleAuthError(null);
          setGoogleAuthStatus("signed-in");
        }
      } catch (error) {
        if (cancelled || currentRequest !== requestId) return;
        console.error(error);

        setGoogleAuthError("Unable to check your Google session. Please refresh the page.");
      }
    }

    function handlePageShow(event: PageTransitionEvent) {
      if (!event.persisted) return;
      setGoogleAuthStatus("checking");
      setGoogleAuthError(null);
      void loadGoogleSession();
    }

    loadGoogleSession();
    window.addEventListener("pageshow", handlePageShow);

    return () => {
      cancelled = true;
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, [isFinanceRoute, pathname]);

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
      pathname === "/coming-soon" ||
      pathname === "/finance/test"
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
    router.push("/api/auth/google/login")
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

      router.push("/finance");
    } catch (error) {
      console.error(error);
      setGoogleAuthStatus("signed-in");
      setGoogleAuthError("Unable to sign out. Please try again.");
    }
  }

  console.log(googleAuthStatus);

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
                {isFinanceRoute && googleAuthError && (
                  <p role="alert" className="p-2 text-red-400">{googleAuthError}</p>
                )}
                {!isFinanceRoute && sessionUser && (
                  <DashboardNav user={sessionUser}/>
                )}
                <div className={`${isFinanceRoute ? "block" : "hidden lg:block"} flex-1 px-2`}>
                  {children}
                </div>
                <div className={!isFinanceRoute ? "lg:hidden flex-1 px-2" : "hidden"}>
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