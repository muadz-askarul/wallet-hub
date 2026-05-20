import { useState } from "react"
import { AlertCircle, ChevronDown, ChevronUp } from "lucide-react"
import { formatCurrency } from "@/lib/utils"

interface PocketOverdraftBannerProps {
  total: number
  diff: number
}

export function PocketOverdraftBanner({
  total,
  diff,
}: PocketOverdraftBannerProps) {
  const [isCollapsed, setIsCollapsed] = useState(true)

  return (
    <div className="animate-in overflow-hidden rounded-xl border border-destructive/20 bg-destructive/5 text-sm fade-in slide-in-from-top-2">
      <button
        onClick={() => setIsCollapsed(!isCollapsed)}
        className="flex w-full items-center justify-between p-4 text-left focus:outline-none"
      >
        <div className="flex items-center gap-2 font-semibold text-destructive">
          <AlertCircle className="size-4" />
          Overdraft Warning
        </div>
        {isCollapsed ? (
          <ChevronDown className="size-4 text-destructive" />
        ) : (
          <ChevronUp className="size-4 text-destructive" />
        )}
      </button>

      {!isCollapsed && (
        <div className="animate-in px-4 pb-4 duration-200 zoom-in-95 fade-in">
          <div className="grid grid-cols-2 gap-4 rounded-lg bg-background/50 p-3">
            <div>
              <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                Upcoming
              </p>
              <p className="font-bold">Rp {formatCurrency(total)}</p>
            </div>
            <div>
              <p className="text-[10px] font-semibold tracking-wider text-destructive uppercase">
                Shortfall
              </p>
              <p className="font-bold text-destructive">
                Rp {formatCurrency(diff)}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
