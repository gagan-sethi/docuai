import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { GoogleOAuthProvider } from "@react-oauth/google";
import "./globals.css";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const inter = Inter({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800", "900"],
});

export const metadata: Metadata = {
  title: "Invonix - AI-Powered Finance Automation Platform",
  description:
    "Automate invoice processing, expense management, VAT reporting, purchase orders, document extraction, and financial insights with Invonix.",
  keywords: [
    "finance automation",
    "invoice automation",
    "expense management",
    "VAT reporting",
    "AI document extraction",
    "accounting automation",
    "financial analytics",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim();

  return (
    // The data attribute makes page changes jump straight to the top, while links
    // within a page still scroll smoothly (see scroll-behavior in globals.css).
    <html lang="en" data-scroll-behavior="smooth" className={`${inter.variable} h-full antialiased`}>
      <body
        className="min-h-full flex flex-col bg-white text-foreground"
        suppressHydrationWarning
      >
        <ToastContainer
          position="top-right"
          autoClose={3000}
          hideProgressBar={false}
          newestOnTop
          closeOnClick
          pauseOnHover
          draggable
          theme="light"
        />
        {googleClientId ? (
          <GoogleOAuthProvider clientId={googleClientId}>
            {children}
          </GoogleOAuthProvider>
        ) : (
          children
        )}
      </body>
    </html>
  );
}
