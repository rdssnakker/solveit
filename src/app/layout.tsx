import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SolveIt - Business Problems, Solved in Days",
  description: "Connect your business challenges with expert no-code builders. Get solutions delivered in days, not months.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
