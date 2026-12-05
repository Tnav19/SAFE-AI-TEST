import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Service overview | Ops Desk",
  description: "Review service traffic, reliability and spend.",
  icons: { icon: "/ops.svg" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return <html lang="en"><body>{children}</body></html>;
}
