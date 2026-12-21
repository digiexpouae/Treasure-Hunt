import { Overpass } from "next/font/google";
import "./globals.css";

const overpass = Overpass({ subsets: ["latin"] });

export const metadata = { title: "Treasure Hunt" };
export const viewport = { themeColor: "#c24a0c" };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={overpass.className}>
      <body>{children}</body>
    </html>
  );
}
