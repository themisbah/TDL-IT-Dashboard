import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import SignOutButton from "@/components/SignOutButton";

const NAV_ITEMS = [
  { href: "/filevine", label: "Filevine / Cases" },
  { href: "/phase-aging", label: "Phase Aging" },
  { href: "/settlements-by-state", label: "Settlements by State" },
  { href: "/cat-tracker", label: "CAT Case Tracker" },
  { href: "/ga-tn-heatmap", label: "GA & TN Heatmap" },
  { href: "/cvfo-waterfall", label: "CVFO / Lead Bridge" },
  { href: "/settlement-triage", label: "Settlement Triage" },
  { href: "/legacy-cleanup", label: "Legacy Cleanup" },
  { href: "/knowledge-base", label: "Knowledge Base" },
  { href: "/helpdesk", label: "IT Helpdesk" },
];

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  return (
    <div className="min-h-screen bg-tdl-bg text-[#e8eaed]">
      <header className="border-b border-white/7 bg-tdl-card px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-8">
          <span className="font-display text-sm text-white uppercase tracking-widest">
            TDL Reporting
          </span>
          <nav className="flex gap-6">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="font-body text-sm text-[#9ca3af] hover:text-tdl-yellow transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-4">
          <span className="font-body text-xs text-[#6b7280]">{session.user.email}</span>
          <SignOutButton />
        </div>
      </header>
      <main className="p-8">{children}</main>
    </div>
  );
}
