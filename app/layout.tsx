import "@fontsource/anton/latin-400.css";
import "@fontsource-variable/dm-sans";
import "lenis/dist/lenis.css";
import "./globals.css";
import "./studio.css";
import "./flight.css";
export const metadata = {
  title: "VYRA — Fuera de serie",
  description:
    "Descubre calzado, audio, moda y accesorios en la tienda de demostración VYRA.",
  robots: { index: false, follow: false },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-CL">
      <body>{children}</body>
    </html>
  );
}
