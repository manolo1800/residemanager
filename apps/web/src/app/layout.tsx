import type { Metadata } from "next";
import { Instrument_Sans, Montserrat, Newsreader } from "next/font/google";
import "./globals.css";

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-instrument",
  display: "swap",
});

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-montserrat",
  display: "swap",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-newsreader",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Sistema de administración de condominios con IA | ResidManager",
  description:
    "ResidManager es la plataforma integral de administración de condominios con IA: cobranza bimoneda (USD/VES), conciliación bancaria automática, accesos QR, reservas, votaciones y reportes en tiempo real.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${instrumentSans.variable} ${montserrat.variable} ${newsreader.variable} scroll-smooth`}
    >
      <body className="font-sans antialiased text-[#0C1726] bg-[#FFFFFF] selection:bg-[#0074D9] selection:text-white">
        {children}
      </body>
    </html>
  );
}

