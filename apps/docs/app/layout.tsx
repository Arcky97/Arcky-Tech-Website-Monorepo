import "./globals.css";
import type { Metadata } from "next";
import ClientLayout from "./ClientLayout";

export const metadata: Metadata = {
  title: "Arcky-Tech Docs",
  description: "Arcky-Tech Docs, a collection of documentation for Arcky's Projects and Tutorials.",
  icons: {
    icon: "favicon.png"
  }
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body id="root" className="min-h-dvh flex flex-col bg-gray-900">
        <ClientLayout>{children}</ClientLayout>
      </body>
    </html>
  );
}