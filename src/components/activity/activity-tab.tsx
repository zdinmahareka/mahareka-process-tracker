import { fmtRelative, avatarInitials } from "@/lib/utils";
import { Activity } from "lucide-react";

interface ActivityTabProps {
  logs: any[];
}

export function ActivityTab({ logs }: ActivityTabProps) {
  if (logs.length === 0) {
    return (
      <div className="text-center py-10">
        <Activity className="w-10 h-10 text-gray-200 mx-auto mb-3" />
        <p className="font-medium text-[#8492a1]">No activity yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-1 max-w-2xl">
      {logs.map((log) => (
        <div key={log.id} className="flex items-start gap-3 py-3 border-b border-gray-50 last:border-0">
          <div className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold text-[#667482] flex-shrink-0 mt-0.5">
            {log.user ? avatarInitials(log.user.name) : "?"}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm text-[#17212b]">
              <span className="font-medium">{log.user?.name ?? "System"}</span>
              {" "}{log.action}
            </p>
            {log.details && (
              <p className="text-xs text-[#8492a1] mt-0.5">{log.details}</p>
            )}
          </div>
          <span className="text-xs text-[#8492a1] flex-shrink-0 mt-0.5">{fmtRelative(log.createdAt)}</span>
        </div>
      ))}
    </div>
  );
}
