import { formatCurrency, cn } from "@/lib/utils"
import { type Transaction } from "@/lib/db"
import { Link } from "react-router-dom"
import { AutoTextSize } from "auto-text-size"

export type EnrichedTransaction = Transaction & {
  categoryName: string
  categoryIcon: string
  pocketName: string
  walletName: string
  destinationPocketName?: string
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
      <div className="flex items-center justify-between gap-2 border-b bg-muted/40 px-4 py-2.5">
        <div className="flex items-center gap-3">
          <span className="text-xl font-bold tracking-tight text-foreground">
            {String(group.date.getDate()).padStart(2, "0")}
          </span>
          <div className="flex flex-col leading-none">
            <span className="text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
              {group.date.toLocaleDateString("en-US", {
                weekday: "short",
              })}
            </span>
            <span className="text-[10px] font-medium text-muted-foreground/80">
              {String(group.date.getMonth() + 1).padStart(2, "0")}.
              {group.date.getFullYear()}
            </span>
          </div>
        </div>
        <div className="flex w-32 flex-1 shrink-0 items-center justify-between gap-2">
          {group.income > 0 && (
            <AutoTextSize
              className="w-full text-right font-bold text-primary"
              maxFontSizePx={14}
              minFontSizePx={8}
            >
              Rp {formatCurrency(group.income)}
            </AutoTextSize>
          )}
          {group.expense > 0 && (
            <AutoTextSize
              className="w-full text-right font-bold text-destructive"
              maxFontSizePx={14}
              minFontSizePx={8}
            >
              Rp {formatCurrency(group.expense)}
            </AutoTextSize>
          )}
        </div>
      </div>

      {/* Transactions List */}
      <div className="divide-y divide-border/40">
        {[...group.transactions]
          .sort((a, b) => b.date - a.date)
          .map((tx) => (
            <Link
              key={tx.id}
              to={`/transactions/edit/${tx.id}`}
              className="flex items-center justify-between px-4 py-3 transition-colors active:bg-muted/50"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted/30 text-lg shadow-inner">
                  {tx.categoryIcon}
                </div>
                <div className="flex min-w-0 flex-1 flex-col leading-tight">
                  <span className="truncate text-sm font-bold text-foreground">
                    {tx.note || tx.pocketName}
                  </span>
                  <span className="mt-0.5 truncate text-[11px] font-medium text-muted-foreground">
                    {tx.type === "transfer" ? (
                      <>
                        {tx.pocketName} → {tx.destinationPocketName || "..."}
                      </>
                    ) : (
                      tx.note && tx.pocketName
                    )}
                  </span>
                </div>
              </div>
              <div className="ml-4 w-32 shrink-0 text-right">
                <AutoTextSize
                  className={cn(
                    "w-full font-bold",
                    tx.type === "income"
                      ? "text-primary"
                      : tx.type === "expense"
                        ? "text-destructive"
                        : "text-foreground"
                  )}
                  maxFontSizePx={14}
                  minFontSizePx={8}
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
