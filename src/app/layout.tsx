import type { Metadata } from "next";
import "./globals.css";

// Uncomment once you add Gilroy font files to src/app/fonts/
// import localFont from "next/font/local";
// const gilroy = localFont({
//   src: [
//     { path: "./fonts/Gilroy-Regular.woff2", weight: "400", style: "normal" },
//     { path: "./fonts/Gilroy-Medium.woff2", weight: "500", style: "normal" },
//     { path: "./fonts/Gilroy-SemiBold.woff2", weight: "600", style: "normal" },
//     { path: "./fonts/Gilroy-Bold.woff2", weight: "700", style: "normal" },
//     { path: "./fonts/Gilroy-ExtraBold.woff2", weight: "800", style: "normal" },
//   ],
//   variable: "--font-gilroy",
//   display: "swap",
// });

export const metadata: Metadata = {
  title: "MoveX - Decentralized Volatility Exchange",
  description: "The first decentralized volatility exchange that trades MOVE contracts.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="antialiased">
      <body>{children}</body>
    </html>
  );
}
