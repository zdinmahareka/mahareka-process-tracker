"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  LayoutDashboard, Building2, CheckSquare, AlertCircle, ClipboardList,
  FileText, Settings, Archive, BarChart2, LogOut, TrendingUp, Palette,
  HardHat, HeartHandshake, Briefcase, Settings2, DollarSign, ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/my-work", label: "My Work", icon: CheckSquare },
  { href: "/issues", label: "Issue Tickets", icon: AlertCircle },
  { href: "/decisions", label: "Decision Log", icon: ClipboardList },
  { href: "/templates", label: "Templates", icon: FileText },
  { href: "/setup", label: "Setup", icon: Settings },
  { href: "/archive", label: "Archive", icon: Archive },
  { href: "/reports", label: "Reports", icon: BarChart2 },
];

const spaces = [
  { href: "/spaces/sales", label: "Sales & Marketing", icon: TrendingUp, color: "#2764b3" },
  { href: "/spaces/design", label: "Design / Fulfillment", icon: Palette, color: "#6e5aa8" },
  { href: "/spaces/project-management", label: "Project Management", icon: HardHat, color: "#167f78" },
  { href: "/spaces/customer-success", label: "Customer Success", icon: HeartHandshake, color: "#2d8454" },
  { href: "/spaces/business-dev", label: "Business Development", icon: Briefcase, color: "#b9721b" },
  { href: "/spaces/system", label: "System & Automation", icon: Settings2, color: "#667482" },
  { href: "/spaces/finance", label: "Finance & Admin", icon: DollarSign, color: "#b84242" },
];

interface SidebarProps {
  userName?: string;
  userRole?: string;
}

export function Sidebar({ userName, userRole }: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside className="h-full flex flex-col bg-white border-r border-gray-200 overflow-y-auto">
      {/* Brand */}
      <div className="px-4 py-4 border-b border-gray-100">
        <Link href="/dashboard" className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#167f78] flex items-center justify-center flex-shrink-0">
            <Building2 className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="text-sm font-bold text-[#17212b] leading-tight">Mahareka</p>
            <p className="text-xs text-[#667482] leading-tight">Process Tracker</p>
          </div>
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-3 space-y-0.5 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                active
                  ? "bg-[#e2f1ef] text-[#0d5f59]"
                  : "text-[#17212b] hover:bg-gray-50"
              )}
            >
              <Icon className={cn("w-4 h-4 flex-shrink-0", active ? "text-[#167f78]" : "text-[#667482]")} />
              {item.label}
            </Link>
          );
        })}

        {/* Spaces section */}
        <div className="pt-4">
          <p className="px-3 text-xs font-bold text-[#8492a1] uppercase tracking-wider mb-1">Spaces</p>
          {spaces.map((space) => {
            const Icon = space.icon;
            const active = pathname.startsWith(space.href);
            return (
              <Link
                key={space.href}
                href={space.href}
                className={cn(
                  "flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                  active
                    ? "bg-[#e2f1ef] text-[#0d5f59]"
                    : "text-[#17212b] hover:bg-gray-50"
                )}
              >
                <Icon className="w-4 h-4 flex-shrink-0" style={{ color: space.color }} />
                <span className="truncate">{space.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* User footer */}
      <div className="px-3 py-3 border-t border-gray-100">
        {userName && (
          <div className="flex items-center gap-2 px-2 mb-2">
            <div className="w-7 h-7 rounded-full bg-[#e2f1ef] flex items-center justify-center text-xs font-bold text-[#167f78] flex-shrink-0">
              {userName.split(" ").slice(0, 2).map(w => w[0]).join("").toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#17212b] truncate">{userName}</p>
              <p className="text-xs text-[#8492a1] truncate">{userRole}</p>
            </div>
          </div>
        )}
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start gap-2 text-[#667482] hover:text-red-600 hover:bg-red-50 text-xs"
          onClick={() => signOut({ callbackUrl: "/login" })}
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </Button>
      </div>
    </aside>
  );
}
