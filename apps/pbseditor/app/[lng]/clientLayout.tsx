"use client";
import { usePathname } from "next/navigation";
import { ROUTES as routes } from "@/config/routes";
import { Suspense, useEffect, useRef, useState } from "react";
import { CookieBanner, CookieConsentProvider, Footer, MainLayoutWrapper, MainRefContext, Sidebar, TOCProvider } from "ui"; 
import { menuItems } from "@/config/menuItems";
import { PBSTOC } from "@/components/PBSTOC";
import { AutoTOCWrapper } from "@/components/AutoTOCWrapper";
import { PBSConfigProvider } from "@/providers/PBSConfigProvider";
import { ToastProvider } from "@/providers/ToastProvider";
import ToastManager from "@/components/toasts/ToastManager";
import PageFooter from "@/components/pageFooter";
import { useGoogleAuth } from "@/hooks/useGoogleAuth";
import { GoogleAuthProvider } from "@/providers/GoogleAuthProvider";

export default function ClientLayout({ children}: { children: React.ReactNode }) {
  const mainRef = useRef<HTMLElement | null>(null);
  const pathname = usePathname();
  const locale = pathname.split("/").filter(Boolean)[0] ?? "en-GB";
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const googleAuth = useGoogleAuth();

  useEffect(() => {
    document.documentElement.style.setProperty("--navbar-height", "48px");

    let lastIsDesktop = window.innerWidth >= 1024;

    const handleResize = () => {
      const isDesktop = window.innerWidth >= 1024;
      if (isDesktop !== lastIsDesktop) {
        setSidebarOpen(isDesktop);
        lastIsDesktop = isDesktop;
      }
    };
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSidebarOpen(window.innerWidth >= 1024);
    
    window.addEventListener("resize", handleResize);
    handleResize();
    
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <CookieConsentProvider>
      <ToastProvider>
        <GoogleAuthProvider>
          <PBSConfigProvider>
            <MainRefContext.Provider value={mainRef}>
              <TOCProvider>
                <ToastManager/>
                <MainLayoutWrapper
                  navbar={{
                    variant: "pbseditor",
                    enableShrink: false, 
                    onToggleSideNav: () => setSidebarOpen(s => !s),
                    isSidebarOpen: sidebarOpen,
                    hasSidenav: true,
                    routes,
                    auth: {
                      status: googleAuth.status,
                      onLogin: googleAuth.login,
                      onLogout: googleAuth.logout
                    }
                  }}
                > 
                  <div className="relative flex overflow-hidden">
                    <Sidebar
                      menuItems={menuItems}
                      docType="main"
                      mainDocs={/^\/[^/]+\/?$/.test(pathname)}
                      basePath={`/${locale}`}
                      isOpen={sidebarOpen}
                      onClose={() => setSidebarOpen(false)}
                    />
                    <CookieBanner/>
                    <main ref={mainRef} className="min-w-0 flex-1">
                      <div className="flex min-h-[calc(100dvh-168px)]">
                        <AutoTOCWrapper>
                          <Suspense>
                            {children}
                          </Suspense>
                        </AutoTOCWrapper>
                        <PBSTOC/>
                      </div>
                      <Footer/>
                    </main>
                  </div>
                </MainLayoutWrapper>
              </TOCProvider>
            </MainRefContext.Provider>
          </PBSConfigProvider>
        </GoogleAuthProvider>

      </ToastProvider>
    </CookieConsentProvider>
  )
}