import { auth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn, statusColor, avatarInitials } from "@/lib/utils";

export default async function SettingsPage() {
  const session = await auth();
  const user = session?.user as any;

  return (
    <div className="p-4 md:p-6 max-w-screen-xl mx-auto space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#17212b]">Settings</h1>
        <p className="text-sm text-[#667482] mt-0.5">Your account and preferences</p>
      </div>

      <Card className="border-gray-200 max-w-md">
        <CardHeader><CardTitle className="text-sm">Profile</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-[#e2f1ef] flex items-center justify-center text-lg font-bold text-[#167f78]">
              {user?.name ? avatarInitials(user.name) : "?"}
            </div>
            <div>
              <p className="font-semibold text-[#17212b]">{user?.name}</p>
              <p className="text-sm text-[#667482]">{user?.email}</p>
              <Badge className={cn("mt-1 text-xs rounded-full", statusColor(user?.role ?? ""))}>
                {user?.role?.replace(/_/g, " ") ?? "Unknown"}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
