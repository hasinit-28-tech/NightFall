import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Nightfall · Blackthorn Village",
  description:
    "Who opened the village gate? Run to the bell, fight a wolf and chase the thief. Play alone or with friends.",
  icons: { icon: "/favicon.svg" },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
