import { formatCurrency, cn } from "@/lib/utils"
import { type Transaction } from "@/lib/db"
import { Link } from "react-router-dom"
import { AutoTextSize } from "./ui/auto-text-size"

export type EnrichedTransaction = Transaction & {
  categoryName: string
  categoryIcon: string
  pocketName: string
  walletName: string
}

export interface TransactionGroupProps {
  group: {
    date: Date
    income: number
    expense: number
    transactions: EnrichedTransaction[]
  }
}

export function TransactionGroup({ group }: TransactionGroupProps) {
  return (
    <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
      {/* Group Header */}
      <div className="flex items-center justify-between border-b bg-muted/30 px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="text-base font-bold tracking-tight">
            {String(group.date.getDate()).padStart(2, "0")}
          </span>
          <div className="flex flex-col items-start leading-tight">
            <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
              {group.date.toLocaleDateString("en-US", {
                weekday: "short",
              })}
            </span>
            <span className="mt-0.5 text-[10px] font-medium text-muted-foreground">
              {String(group.date.getMonth() + 1).padStart(2, "0")}.
              {group.date.getFullYear()}
            </span>
          </div>
        </div>
        <div className="flex flex-col items-end gap-0.5">
          {group.income > 0 && (
            <AutoTextSize
              className="font-bold text-primary"
              maxSizeRem={1}
              minSizeRem={0.75}
            >
              Rp {formatCurrency(group.income)}
            </AutoTextSize>
          )}
          {group.expense > 0 && (
            <AutoTextSize
              className="font-bold text-destructive"
              maxSizeRem={1}
              minSizeRem={0.75}
            >
              Rp {formatCurrency(group.expense)}
            </AutoTextSize>
          )}
        </div>
      </div>

      {/* Transactions List */}
      <div className="space-y-0 py-1">
        {[...group.transactions]
          .sort((a, b) => b.date - a.date)
          .map((tx) => (
            <Link
              key={tx.id}
              to={`/transactions/edit/${tx.id}`}
              className="flex items-center justify-between px-3 py-2.5 transition-colors hover:bg-muted/50"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted/40 text-lg">
                  {tx.categoryIcon}
                </div>
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-[14px] font-semibold text-foreground">
                    {tx.note || tx.pocketName}
                  </span>
                  <span className="truncate text-[11px] text-muted-foreground">
                    {tx.note && tx.pocketName}
                  </span>
                </div>
              </div>
              <div className="ml-3 max-w-[30%] shrink-0 text-right">
                <AutoTextSize
                  className={cn(
                    "font-bold",
                    tx.type === "income"
                      ? "text-primary"
                      : tx.type === "expense"
                        ? "text-destructive"
                        : "text-foreground"
                  )}
                  maxSizeRem={0.875}
                  minSizeRem={0.65}
                >
                  Rp {formatCurrency(tx.amount)}
                </AutoTextSize>
              </div>
            </Link>
          ))}
      </div>
    </div>
  )
}
