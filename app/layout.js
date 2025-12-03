import "@/styles/globals.css";

export const metadata = {
  title: "Product AI Platform",
  description: "Upload product images, generate AI-powered titles and descriptions, and manage your product listings",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}

