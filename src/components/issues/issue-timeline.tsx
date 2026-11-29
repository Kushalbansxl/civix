import type { Role } from "@/generated/prisma/enums";
import { STATUS_META } from "@/lib/issues/display";
import { formatDate } from "@/lib/issues/format";
import type { IssueDetail } from "@/server/services/issues";

type IssueTimelineProps = { updates: IssueDetail["updates"] };

/** Who made a change, without names (Decision C). */
const ACTOR_LABELS: Record<Role, string> = {
  CITIZEN: "by the reporter",
  OFFICIAL: "by an official",
  ADMIN: "by an administrator",
};

/** Every status change, oldest first. */
export function IssueTimeline({ updates }: IssueTimelineProps) {
  return (
    <ol className="space-y-4 border-l-2 pl-5">
      {updates.map((update) => {
        const meta = STATUS_META[update.newStatus];
        const Icon = meta.icon;
        return (
          <li key={update.id} className="relative">
            <span className="absolute -left-[31px] top-0.5 grid size-5 place-items-center rounded-full bg-background ring-2 ring-border">
              <Icon className="size-3" aria-hidden />
            </span>

            <p className="font-medium">
              {update.previousStatus === null ? "Report submitted" : meta.label}
            </p>

            <p className="text-xs text-muted-foreground">
              {formatDate(update.createdAt)} · {ACTOR_LABELS[update.updatedBy.role]}
            </p>
            {update.remarks && (
              <p className="text-sm mt-1 text-muted-foreground">
                {update.remarks}
              </p>
            )}
          </li>
        );
      })}
    </ol>
  );
}
