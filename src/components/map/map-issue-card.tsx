import { formatReference } from "@/lib/issues/format";
import type { MapPin } from "@/server/services/issues";
import { PriorityBadge } from "../issues/priority-badge";
import { StatusBadge } from "../issues/status-badge";
import Link from "next/link";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

type MapIssueCardProps = { pin: MapPin; onClose: () => void };

export function MapIssueCard({ pin, onClose }: MapIssueCardProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-start justify-between gap-2">
        <p className="font-mono text-xs text-muted-foreground">
          {formatReference(pin.referenceNumber)}
        </p>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onClose}
          aria-label="Close"
        >
          <X aria-hidden />
        </Button>
      </div>

      <p className="font-medium">{pin.title}</p>
      <div className="flex flex-wrap gap-1.5">
        <StatusBadge size="sm" status={pin.status} />
        <PriorityBadge size="sm" priority={pin.priority} />
      </div>
      <Link
        href={`/issues/${pin.id}`}
        className="text-sm font-medium text-primary underline-offset-4 hover:underline"
      >
        View report
      </Link>
    </div>
  );
}
