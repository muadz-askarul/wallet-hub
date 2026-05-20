import { AlertCircle } from "lucide-react"
import { formatCurrency } from "@/lib/utils"

interface PocketOverdraftBannerProps {
  pocketName: string
  monthName: string
  total: number
  diff: number
}

export function PocketOverdraftBanner({
  pocketName,
  monthName,
  total,
  diff,
}: PocketOverdraftBannerProps) {
  return (
    <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-sm animate-in fade-in slide-in-from-top-2">
      <div className="flex items-center gap-2 text-destructive font-semibold mb-2">
        <AlertCircle className="size-4" />
        Overdraft Warning
      </div>
      <p className="text-muted-foreground mb-3 leading-tight">
        Pocket <span className="font-bold text-foreground">{pocketName}</span> is projected to go below zero by the end of {monthName}.
      </p>
      <div className="grid grid-cols-2 gap-4 rounded-lg bg-background/50 p-3">
        <div>
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Upcoming</p>
          <p className="font-bold">Rp {formatCurrency(total)}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground text-destructive">Shortfall</p>
          <p className="font-bold text-destructive">Rp {formatCurrency(diff)}</p>
        </div>
      </div>
    </div>
  )
}
