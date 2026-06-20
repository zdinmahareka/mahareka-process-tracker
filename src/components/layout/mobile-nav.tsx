"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  Menu, X, Building2, LayoutDashboard, CheckSquare, AlertCircle,
  ClipboardList, FileText, Settings, Archive, BarChart2, LogOut,
  TrendingUp, Palette, HardHat, HeartHandshake, Briefcase, Settings2, DollarSign,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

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

interface MobileNavProps {
  userName?: string;
  pageTitle?: string;
}

export function MobileNav({ userName, pageTitle }: MobileNavProps) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 flex items-center gap-3 px-4 h-14 bg-white border-b border-gray-200 md:hidden">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="h-9 w-9">
            <Menu className="h-5 w-5" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-[280px] p-0 overflow-y-auto">
          <div className="px-4 py-4 border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#167f78] flex items-center justify-center">
                <Building2 className="w-4 h-4 text-white" />
              </div>
              <span className="font-bold text-sm">Mahareka PT</span>
            </div>
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setOpen(false)}>
              <X className="h-4 w-4" />
            </Button>
          </div>

          <nav className="px-3 py-3 space-y-0.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium",
                    active ? "bg-[#e2f1ef] text-[#0d5f59]" : "text-[#17212b] hover:bg-gray-50"
                  )}
                >
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  {item.label}
                </Link>
              );
            })}

            <div className="pt-3">
              <p className="px-3 text-xs font-bold text-[#8492a1] uppercase tracking-wider mb-1">Spaces</p>
              {spaces.map((space) => {
                const Icon = space.icon;
                const active = pathname.startsWith(space.href);
                return (
                  <Link
                    key={space.href}
                    href={space.href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium",
                      active ? "bg-[#e2f1ef] text-[#0d5f59]" : "text-[#17212b] hover:bg-gray-50"
                    )}
                  >
                    <Icon className="w-4 h-4 flex-shrink-0" style={{ color: space.color }} />
                    <span className="truncate">{space.label}</span>
                  </Link>
                );
              })}
            </div>
          </nav>

          <div className="px-3 py-3 border-t border-gray-100 mt-2">
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start gap-2 text-[#667482] hover:text-red-600 text-xs"
              onClick={() => { setOpen(false); signOut({ callbackUrl: "/login" }); }}
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out ({userName})
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      <div className="flex items-center gap-2 flex-1 min-w-0">
        <Building2 className="w-4 h-4 text-[#167f78] flex-shrink-0" />
        <span className="font-semibold text-sm text-[#17212b] truncate">{pageTitle ?? "Mahareka PT"}</span>
      </div>
    </header>
  );
}
