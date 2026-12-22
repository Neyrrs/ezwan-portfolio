import "../globals.css";
import { Document, metadata as meta, viewport } from "@/components/Document";

export { viewport };
export const metadata = meta("id");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <Document lang="id">{children}</Document>;
}
