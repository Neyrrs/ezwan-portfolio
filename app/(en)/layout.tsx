import "../globals.css";
import { Document, metadata as meta, viewport } from "@/components/Document";

export { viewport };
export const metadata = meta("en");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <Document lang="en">{children}</Document>;
}
