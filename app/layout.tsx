import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Anime Edit Rank",
  description: "Classifica degli anime edit più visti su YouTube"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="it">
      <body>{children}</body>
    </html>
  );
}
