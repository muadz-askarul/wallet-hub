import { useState, useMemo, useRef, useEffect, useCallback } from "react"
import { useLiveQuery } from "dexie-react-hooks"
import { db } from "@/lib/db"
import { cn, formatCurrency } from "@/lib/utils"
import { Link, useSearchParams } from "react-router-dom"
import {
  ChevronLeft,
  ChevronRight,
  Repeat,
  Target,
  Plus,
  ChevronsLeftRightEllipsis,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  TransactionGroup,
  type EnrichedTransaction,
} from "@/components/transaction-group"
import { PageHeader } from "@/components/ui/page-header"
import {
  getPocketOverdraft,
  type OverdraftInfo,
} from "@/lib/services/pocket-service"
import { PocketOverdraftBanner } from "@/components/pocket-overdraft-banner"

interface EnrichedTransactionGroup {
  date: Date
  income: number
  expense: number
  transactions: EnrichedTransaction[]
}

export function TransactionsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const walletIdFilter = searchParams.get("walletId")
  // One scope at a time: a wallet filter supersedes a pocket filter.
  const pocketIdFilter = walletIdFilter ? null : searchParams.get("pocketId")

  const [currentDate, setCurrentDate] = useState(() => {
    const d = new Date()
    d.setDate(1)
    d.setHours(0, 0, 0, 0)
    return d
  })
  const [showAll, setShowAll] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [pickerYear, setPickerYear] = useState(() => new Date().getFullYear())
  const pickerRef = useRef<HTMLDivElement>(null)

  // Close picker on click outside
  useEffect(() => {
    if (!pickerOpen) return
    const handler = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setPickerOpen(false)
      }
    }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [pickerOpen])

  const handlePickMonth = useCallback(
    (month: number) => {
      setCurrentDate(() => {
        const d = new Date(pickerYear, month, 1)
        d.setHours(0, 0, 0, 0)
        return d
      })
      setShowAll(false)
      setPickerOpen(false)
    },
    [pickerYear]
  )

  const MONTH_LABELS = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ]

  const data = useLiveQuery(
    async () => {
      const pockets = await db.pockets.toArray()
      const wallets = await db.wallets.toArray()
      const categories = await db.categories.toArray()

      const pocketById = new Map(pockets.map((p) => [p.id, p]))
      const walletIdOfPocket = (pocketId?: string) =>
        pocketId ? pocketById.get(pocketId)?.walletId : undefined

      const txs = await db.transactions.orderBy("date").reverse().toArray()

      const grouped: Record<
        string,
        {
          date: Date
          income: number
          expense: number
          transactions: EnrichedTransaction[]
        }
      > = {}

      for (const tx of txs) {
        const sourceWalletId = walletIdOfPocket(tx.pocketId)
        const destinationWalletId = walletIdOfPocket(tx.destinationPocketId)

        // If a wallet filter is specified, only show transactions touching it
        if (
          walletIdFilter &&
          sourceWalletId !== walletIdFilter &&
          destinationWalletId !== walletIdFilter
        ) {
          continue
        }

        // If a pocket filter is specified, only show transactions belonging to it (source or destination)
        if (
          pocketIdFilter &&
          tx.pocketId !== pocketIdFilter &&
          tx.destinationPocketId !== pocketIdFilter
        ) {
          continue
        }

        const d = new Date(tx.date)

        // Filter by month if showAll is false
        if (!showAll) {
          if (
            d.getMonth() !== currentDate.getMonth() ||
            d.getFullYear() !== currentDate.getFullYear()
          ) {
            continue
          }
        }

        const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
          2,
          "0"
        )}-${String(d.getDate()).padStart(2, "0")}`

        if (!grouped[dateStr]) {
          grouped[dateStr] = {
            date: d,
            income: 0,
            expense: 0,
            transactions: [],
          }
        }

        if (tx.type === "income") {
          grouped[dateStr].income += tx.amount
        } else if (tx.type === "expense") {
          grouped[dateStr].expense += tx.amount
        } else if (tx.type === "transfer" && pocketIdFilter) {
          if (tx.pocketId === pocketIdFilter) {
            grouped[dateStr].expense += tx.amount
          } else if (tx.destinationPocketId === pocketIdFilter) {
            grouped[dateStr].income += tx.amount
          }
        } else if (tx.type === "transfer" && walletIdFilter) {
          // A transfer between two pockets of the same wallet moves no money
          // out of or into the wallet, so it counts as neither.
          const internal =
            sourceWalletId === walletIdFilter &&
            destinationWalletId === walletIdFilter
          if (!internal) {
            if (sourceWalletId === walletIdFilter) {
              grouped[dateStr].expense += tx.amount
            } else if (destinationWalletId === walletIdFilter) {
              grouped[dateStr].income += tx.amount
            }
          }
        }

        const category = categories.find((c) => c.id === tx.categoryId)
        const pocket = pockets.find((p) => p.id === tx.pocketId)
        const wallet = pocket
          ? wallets.find((w) => w.id === pocket.walletId)
          : undefined
        const destinationPocket = tx.destinationPocketId
          ? pockets.find((p) => p.id === tx.destinationPocketId)
          : undefined

        const fallbackIcon =
          tx.type === "income" ? "💵" : tx.type === "transfer" ? "↔️" : "🛒"

        grouped[dateStr].transactions.push({
          ...tx,
          categoryName:
            category?.name ||
            (tx.type === "transfer" ? "Transfer" : "Adjustment"),
          categoryIcon: category?.icon || fallbackIcon,
          pocketName: pocket?.name || "Unknown Pocket",
          walletName: wallet?.name || "Unknown Wallet",
          destinationPocketName: destinationPocket?.name,
        })
      }

      const transactionGroups = Object.values(grouped).sort(
        (a, b) => b.date.getTime() - a.date.getTime()
      )

      const activePocket = pocketIdFilter
        ? pockets.find((p) => p.id === pocketIdFilter)
        : undefined
      const activeWallet = walletIdFilter
        ? wallets.find((w) => w.id === walletIdFilter)
        : undefined

      let overdraft: OverdraftInfo | null = null
      if (activePocket && !showAll) {
        overdraft = await getPocketOverdraft(activePocket.id, currentDate)
      }

      return {
        groups: transactionGroups,
        activePocket,
        activeWallet,
        overdraft,
      }
    },
    [currentDate, showAll, pocketIdFilter, walletIdFilter],
    {
      groups: [] as EnrichedTransactionGroup[],
      activePocket: undefined,
      activeWallet: undefined,
      overdraft: null,
    }
  )

  const { groups = [], activePocket, activeWallet, overdraft } = data || {}

  const summary = useMemo(() => {
    const income = groups.reduce((s, g) => s + g.income, 0)
    const expense = groups.reduce((s, g) => s + g.expense, 0)
    return { income, expense, net: income - expense }
  }, [groups])

  const handlePrevMonth = () => {
    setCurrentDate((prev) => {
      const d = new Date(prev)
      d.setMonth(d.getMonth() - 1)
      return d
    })
  }

  const handleNextMonth = () => {
    setCurrentDate((prev) => {
      const d = new Date(prev)
      d.setMonth(d.getMonth() + 1)
      return d
    })
  }

  const monthYearLabel = currentDate.toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
  })

  return (
    <div>
      {/* Header */}
      <PageHeader className="justify-between">
        {showAll ? (
          <span className="text-sm font-semibold text-primary">
            All Transactions
          </span>
        ) : (
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={handlePrevMonth}
              className="h-8 w-8 text-muted-foreground"
            >
              <ChevronLeft className="size-5" />
            </Button>
            <div className="relative" ref={pickerRef}>
              <button
                type="button"
                onClick={() => {
                  setPickerYear(currentDate.getFullYear())
                  setPickerOpen((v) => !v)
                }}
                className="w-20 cursor-pointer text-center text-sm font-semibold transition-colors hover:text-primary"
              >
                {monthYearLabel}
              </button>

              {pickerOpen && (
                <div className="fixed inset-x-0 top-16 z-50 mx-auto w-[calc(100%-2rem)] max-w-sm rounded-xl border bg-popover p-3 shadow-lg">
                  {/* Year nav */}
                  <div className="mb-2 flex items-center justify-between">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-7"
                      onClick={() => setPickerYear((y) => y - 1)}
                    >
                      <ChevronLeft className="size-4" />
                    </Button>
                    <span className="text-sm font-semibold">{pickerYear}</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-7"
                      onClick={() => setPickerYear((y) => y + 1)}
                    >
                      <ChevronRight className="size-4" />
                    </Button>
                  </div>
                  {/* Month grid */}
                  <div className="grid grid-cols-4 gap-1">
                    {MONTH_LABELS.map((label, i) => {
                      const isActive =
                        currentDate.getMonth() === i &&
                        currentDate.getFullYear() === pickerYear
                      return (
                        <button
                          key={label}
                          type="button"
                          onClick={() => handlePickMonth(i)}
                          className={cn(
                            "rounded-lg py-1.5 text-xs font-medium transition-colors",
                            isActive
                              ? "bg-primary text-primary-foreground"
                              : "hover:bg-muted"
                          )}
                        >
                          {label}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleNextMonth}
              className="h-8 w-8 text-muted-foreground"
            >
              <ChevronRight className="size-5" />
            </Button>
          </div>
        )}

        <div className="flex items-center gap-2">
          <Button
            variant={showAll ? "secondary" : "ghost"}
            size="icon"
            onClick={() => setShowAll(!showAll)}
            className="size-9"
          >
            <ChevronsLeftRightEllipsis
              className={cn("size-5", showAll && "text-primary")}
            />
            <span className="sr-only">Toggle Show All</span>
          </Button>
          <div className="mx-1 h-6 w-px bg-accent-foreground"></div>
          <Button variant="ghost" size="icon" className="size-9">
            <Link to="/reminders">
              <Repeat className="size-5" />
            </Link>
          </Button>
          <Button variant="ghost" size="icon" className="size-9" disabled>
            <Link to="/goals">
              <Target className="size-5" />
            </Link>
          </Button>
          {pocketIdFilter && (
            <Button variant="ghost" size="icon" className="size-9">
              <Link to={`/transactions/new?pocketId=${pocketIdFilter}`}>
                <Plus className="size-5" />
              </Link>
            </Button>
          )}
        </div>
      </PageHeader>

      <div>
        <div className="sticky top-16 z-10 space-y-2 bg-background/95 p-4 pb-2 backdrop-blur supports-backdrop-filter:bg-background/60">
          {/* Wallet Filter Chip */}
          {activeWallet && (
            <div className="flex items-center justify-between rounded-xl border border-primary/20 bg-primary/5 px-4 py-2.5 text-sm">
              <div className="flex items-center gap-2 text-foreground">
                <span className="flex h-2 w-2 animate-pulse rounded-full bg-primary" />
                <span>
                  Wallet:{" "}
                  <strong className="font-semibold text-primary">
                    {activeWallet.name}
                  </strong>
                </span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs text-muted-foreground hover:bg-primary/10 hover:text-foreground"
                onClick={() => {
                  const params = new URLSearchParams(searchParams)
                  params.delete("walletId")
                  params.delete("pocketId")
                  setSearchParams(params)
                }}
              >
                Clear Filter
              </Button>
            </div>
          )}

          {/* Pocket Filter Chip */}
          {activePocket && (
            <div className="flex items-center justify-between rounded-xl border border-primary/20 bg-primary/5 px-4 py-2.5 text-sm">
              <div className="flex items-center gap-2 text-foreground">
                <span className="flex h-2 w-2 animate-pulse rounded-full bg-primary" />
                <span>
                  Pocket:{" "}
                  <strong className="font-semibold text-primary">
                    {activePocket.name}
                  </strong>
                </span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs text-muted-foreground hover:bg-primary/10 hover:text-foreground"
                onClick={() => {
                  const params = new URLSearchParams(searchParams)
                  params.delete("pocketId")
                  setSearchParams(params)
                }}
              >
                Clear Filter
              </Button>
            </div>
          )}

          {/* Overdraft Banner */}
          {activePocket && overdraft && !showAll && (
            <PocketOverdraftBanner
              total={overdraft.total}
              diff={overdraft.diff}
            />
          )}

          {/* Monthly Summary Card */}
          {!showAll && (
            <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
              <div className="flex divide-x">
                <div className="flex flex-1 flex-col items-center py-3">
                  <span className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                    Income
                  </span>
                  <span className="mt-0.5 text-sm font-bold text-primary">
                    {formatCurrency(summary.income)}
                  </span>
                </div>
                <div className="flex flex-1 flex-col items-center py-3">
                  <span className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                    Expense
                  </span>
                  <span className="mt-0.5 text-sm font-bold text-destructive">
                    {formatCurrency(summary.expense)}
                  </span>
                </div>
                <div className="flex flex-1 flex-col items-center py-3">
                  <span className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                    Total
                  </span>
                  <span className="mt-0.5 text-sm font-bold">
                    {formatCurrency(summary.net)}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="p-4 pt-0">
          {groups.length === 0 ? (
            <div className="flex h-40 flex-col items-center justify-center text-muted-foreground">
              <p>No transactions found.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {groups.map((group) => (
                <TransactionGroup
                  key={group.date.toISOString()}
                  group={group}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
