import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Society Meet · Your local circle",
  description:
    "Find friends in your local club through shared interests. Join an invite-only circle and chat after both people agree.",
  icons: { icon: "/favicon.svg" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
