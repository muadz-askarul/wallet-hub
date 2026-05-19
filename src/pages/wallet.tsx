import { useState } from "react"
import { useLiveQuery } from "dexie-react-hooks"
import { formatCurrency, cn } from "@/lib/utils"
import { db } from "@/lib/db"
import { Link, useNavigate } from "react-router-dom"
import { getPocketBalance } from "@/lib/services/transaction-service"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Plus,
  GripVertical,
  Edit,
  MoreVertical,
  AlertCircle,
  Calendar,
} from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import {
  DndContext,
  closestCenter,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core"
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable"
import { CSS, type Transform } from "@dnd-kit/utilities"
import { PageHeader } from "@/components/ui/page-header"
import { AutoTextSize } from "auto-text-size"

import { Badge } from "@/components/ui/badge"

// ─── Sortable Wallet Card ──────────────────────────────────────────────────────

interface SortableWalletProps {
  walletId: string
  walletName: string
  walletType?: "normal" | "loan"
  walletBalance: number
  pockets: { id: string; name: string; walletId: string }[]
  pocketBalances: Record<string, number>
  pocketOverdrafts: Record<string, { total: number; diff: number }>
  orderMode: boolean
  onEdit: () => void
  onShowOverdraft: (pocketName: string, total: number, diff: number) => void
}

function SortableWallet({
  walletId,
  walletName,
  walletType,
  walletBalance,
  pockets,
  pocketBalances,
  pocketOverdrafts,
  orderMode,
  onEdit,
  onShowOverdraft,
}: SortableWalletProps) {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id: walletId })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: 1,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="overflow-hidden rounded-xl border bg-card shadow-sm"
    >
      <div className="flex items-center border-b bg-muted/30 px-4 py-2">
        {/* Drag handle */}
        {orderMode && (
          <button
            {...attributes}
            {...listeners}
            className="mr-3 cursor-grab touch-none text-muted-foreground active:cursor-grabbing"
          >
            <GripVertical className="size-5" />
          </button>
        )}

        <div className="flex flex-1 items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-semibold">{walletName}</h3>
            {walletType === "loan" && (
              <Badge variant="secondary" className="rounded-lg px-1.5 py-0">
                Loan
              </Badge>
            )}
          </div>
          <p
            className={cn(
              "font-semibold",
              walletType === "loan"
                ? walletBalance > 0
                  ? "text-destructive"
                  : "text-primary"
                : walletBalance < 0
                  ? "text-destructive"
                  : "text-muted-foreground"
            )}
          >
            Rp {formatCurrency(Math.abs(walletBalance))}
          </p>
        </div>

        {!orderMode && (
          <Button
            variant="ghost"
            size="icon"
            className="ml-2 size-8"
            onClick={onEdit}
          >
            <Edit className="size-4" />
          </Button>
        )}
      </div>

      <div className="space-y-0.5 py-1">
        {pockets.map((pocket) => {
          const balance = pocketBalances[pocket.id] || 0
          const overdraft = pocketOverdrafts[pocket.id]

          return (
            <div
              key={pocket.id}
              className="flex items-center justify-between px-4 py-2.5 transition-colors hover:bg-muted/40"
            >
              <div className="flex min-w-0 items-center gap-2">
                <Link
                  to={`/transactions?pocketId=${pocket.id}`}
                  className="truncate text-sm font-medium hover:underline"
                >
                  {pocket.name}
                </Link>
                {overdraft.total !== 0 && (
                  <button
                    onClick={() =>
                      onShowOverdraft(
                        pocket.name,
                        overdraft.total,
                        overdraft.diff
                      )
                    }
                    className="shrink-0 animate-pulse text-destructive"
                  >
                    <AlertCircle className="size-4" />
                  </button>
                )}
              </div>
              <AutoTextSize
                maxFontSizePx={14}
                className={cn(
                  "ml-2 text-xs font-medium",
                  walletType === "loan"
                    ? balance > 0
                      ? "text-destructive"
                      : "text-primary"
                    : balance < 0
                      ? "text-destructive"
                      : "text-foreground"
                )}
              >
                Rp {formatCurrency(Math.abs(balance))}
              </AutoTextSize>
            </div>
          )
        })}
        {pockets.length === 0 && (
          <p className="py-2 text-center text-sm text-muted-foreground">
            No pockets. Edit wallet to add pockets.
          </p>
        )}
      </div>
    </div>
  )
}

const restrictToVerticalAxis = ({ transform }: { transform: Transform }) => ({
  ...transform,
  x: 0,
})

// ─── Main WalletPage ──────────────────────────────────────────────────────────

export function WalletPage() {
  const navigate = useNavigate()
  const [overdraftInfo, setOverdraftInfo] = useState<{
    pocketName: string
    total: number
    diff: number
  } | null>(null)

  const { wallets, pockets, pocketBalances, walletBalances, pocketOverdrafts } =
    useLiveQuery(
      async () => {
        const w = await db.wallets.toArray()
        w.sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        const p = await db.pockets
          .filter((p) => !p.deletedAt)
          .toArray()
          .then((ps) => ps.sort((a, b) => (a.order ?? 0) - (b.order ?? 0)))
        const pb: Record<string, number> = {}
        const wb: Record<string, number> = {}
        const po: Record<string, { total: number; diff: number }> = {}

        for (const wallet of w) wb[wallet.id] = 0

        // Get current date boundaries
        const now = new Date()
        const endOfMonth = new Date(
          now.getFullYear(),
          now.getMonth() + 1,
          0,
          23,
          59,
          59,
          999
        ).getTime()

        const schedules = await db.schedules
          .where("isActive")
          .equals(1)
          .and((s) => s.nextDueDate <= endOfMonth)
          .toArray()

        for (const pocket of p) {
          const balance = await getPocketBalance(pocket.id)
          pb[pocket.id] = balance
          if (wb[pocket.walletId] !== undefined) wb[pocket.walletId] += balance

          // Overdraft calculation: balance + incoming - outgoing schedules this month
          const totalOutgoing = schedules.reduce((acc, s) => {
            if (
              s.pocketId === pocket.id &&
              (s.transactionType === "expense" ||
                s.transactionType === "transfer")
            ) {
              return acc + s.amount
            }
            return acc
          }, 0)

          const totalIncoming = schedules.reduce((acc, s) => {
            const isIncome =
              s.pocketId === pocket.id && s.transactionType === "income"
            const isTransferIn =
              s.destinationPocketId === pocket.id &&
              s.transactionType === "transfer"
            if (isTransferIn || isIncome) {
              return acc + s.amount
            }
            return acc
          }, 0)

          const projectedBalance = balance + totalIncoming - totalOutgoing

          if (projectedBalance < 0) {
            po[pocket.id] = {
              total: totalOutgoing - totalIncoming,
              diff: Math.abs(projectedBalance),
            }
          }
        }

        return {
          wallets: w,
          pockets: p,
          pocketBalances: pb,
          walletBalances: wb,
          pocketOverdrafts: po,
        }
      },
      [],
      {
        wallets: [],
        pockets: [],
        pocketBalances: {} as Record<string, number>,
        walletBalances: {} as Record<string, number>,
        pocketOverdrafts: {} as Record<string, { total: number; diff: number }>,
      }
    )

  // DnD sensors — pointer + touch for mobile
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 250, tolerance: 5 },
    })
  )

  // UI State
  const [orderMode, setOrderMode] = useState(false)

  // ── Wallet DnD ────────────────────────────────────────────────────────────

  const handleWalletDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return

    const oldIndex = wallets.findIndex((w) => w.id === active.id)
    const newIndex = wallets.findIndex((w) => w.id === over.id)
    if (oldIndex === -1 || newIndex === -1) return

    const reordered = arrayMove(wallets, oldIndex, newIndex)
    // Persist order
    await Promise.all(
      reordered.map((w, i) => db.wallets.update(w.id, { order: i }))
    )
  }

  return (
    <>
      <div>
        {/* Sticky Header */}
        <PageHeader className="justify-between">
          <h1 className="text-lg font-semibold">Wallets</h1>

          {!orderMode && (
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="size-9"
                onClick={() => navigate("/reminders")}
              >
                <Calendar className="size-5" />
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button variant="ghost" size="icon" className="size-9" />
                  }
                >
                  <MoreVertical className="size-5" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => navigate("/wallet/new")}>
                    <Plus className="mr-2 size-4" />
                    Add
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setOrderMode((prev) => !prev)}
                  >
                    <GripVertical className="mr-2 size-4" />
                    Order
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}

          {orderMode && (
            <Button
              variant="default"
              size="sm"
              onClick={() => setOrderMode(false)}
            >
              Save
            </Button>
          )}
        </PageHeader>

        <div className="p-4">
          {wallets.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No wallets configured.
            </p>
          ) : (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleWalletDragEnd}
              modifiers={[restrictToVerticalAxis]}
            >
              <SortableContext
                items={wallets.map((w) => w.id)}
                strategy={verticalListSortingStrategy}
              >
                <div className="space-y-6">
                  {wallets.map((wallet) => (
                    <SortableWallet
                      key={wallet.id}
                      walletId={wallet.id}
                      walletName={wallet.name}
                      walletType={wallet.type}
                      walletBalance={walletBalances[wallet.id] || 0}
                      pockets={pockets.filter((p) => p.walletId === wallet.id)}
                      pocketBalances={pocketBalances}
                      pocketOverdrafts={pocketOverdrafts}
                      orderMode={orderMode}
                      onEdit={() => navigate(`/wallet/edit/${wallet.id}`)}
                      onShowOverdraft={(pocketName, total, diff) =>
                        setOverdraftInfo({ pocketName, total, diff })
                      }
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          )}
        </div>
      </div>

      <Dialog
        open={!!overdraftInfo}
        onOpenChange={(open) => !open && setOverdraftInfo(null)}
      >
        <DialogContent className="max-w-[320px] rounded-3xl p-6">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertCircle className="size-5" />
              Overdraft Warning
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <p className="text-sm leading-relaxed text-muted-foreground">
              Pocket{" "}
              <span className="font-bold text-foreground">
                {overdraftInfo?.pocketName}
              </span>{" "}
              is projected to go below zero by the end of this month.
            </p>
            <div className="space-y-2 rounded-2xl bg-muted/50 p-4">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">
                  Upcoming Reminders:
                </span>
                <span className="font-bold">
                  Rp {formatCurrency(Math.abs(overdraftInfo?.total || 0))}
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Shortfall:</span>
                <span className="font-bold text-destructive">
                  Rp {formatCurrency(Math.abs(overdraftInfo?.diff || 0))}
                </span>
              </div>
            </div>
            <p className="text-[11px] text-muted-foreground italic">
              *Calculated based on unfinished scheduled transactions for the
              current month.
            </p>
          </div>
          <DialogFooter>
            <Button
              className="w-full rounded-xl font-bold"
              onClick={() => setOverdraftInfo(null)}
            >
              Got it
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
