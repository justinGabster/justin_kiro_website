import type { Metadata } from "next";
import type { ReactNode } from "react";

import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Justin A Jose | Portfolio",
    template: "%s | Justin A Jose",
  },
  description:
    "The portfolio of Justin A Jose, a PUP Manila student specializing in artificial intelligence and machine learning.",
  applicationName: "Justin A Jose Portfolio",
  keywords: [
    "Justin A Jose",
    "portfolio",
    "artificial intelligence",
    "machine learning",
    "PUP Manila",
  ],
  authors: [{ name: "Justin A Jose" }],
  creator: "Justin A Jose",
  openGraph: {
    title: "Justin A Jose | Portfolio",
    description:
      "Projects, events, and certifications from Justin A Jose.",
    siteName: "Justin A Jose Portfolio",
    type: "website",
  },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
