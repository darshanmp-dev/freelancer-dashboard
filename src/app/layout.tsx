import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/theme-provider";
import { DatabaseProvider } from "@/components/providers/database-provider";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Solo — The Freelance OS",
  description:
    "A calm, all-in-one workspace for freelancers. Manage clients, projects, time, invoices, and your entire business from one place.",
  keywords: ["freelance", "freelancer", "management", "workspace", "invoicing", "time tracking"],
  authors: [{ name: "Solo" }],
  icons: {
    icon: "/logo.svg",
  },
};

// viewport-fit=cover lets us use `env(safe-area-inset-*)` for the
// notch / home indicator on modern phones. Critical for the
// full-screen mobile chat view.
export const viewport: Viewport = {
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${jetbrainsMono.variable} font-sans antialiased bg-background text-foreground`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <DatabaseProvider>
            {children}
            <Toaster
              position="bottom-right"
              toastOptions={{
                style: {
                  borderRadius: "0.625rem",
                  border: "1px solid var(--border)",
                  background: "var(--popover)",
                  color: "var(--popover-foreground)",
                },
              }}
            />
          </DatabaseProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
