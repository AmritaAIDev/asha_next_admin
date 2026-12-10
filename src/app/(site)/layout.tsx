import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import "../site.css";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="site">
      <SiteHeader />
      <main>{children}</main>
      <SiteFooter />
    </div>
  );
}
