import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { useLiveQuery } from "dexie-react-hooks"
import { db } from "@/lib/db"
import { triggerReminderPayment } from "@/lib/services/recurring-service"
import { formatCurrency } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import {
  ArrowLeft,
  Calendar,
  Receipt,
  Repeat,
  Check,
  Wallet as WalletIcon,
  Plus,
  Edit,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { PageHeader } from "@/components/ui/page-header"

export function RemindersPage() {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState<"reminders" | "templates">(
    "reminders"
  )
  const [processingId, setProcessingId] = useState<string | null>(null)

  // Load all schedules, wallets, pockets, and categories
  const schedules = useLiveQuery(
    () => db.schedules.where("isActive").equals(1).toArray(),
    [],
    []
  )
  const wallets = useLiveQuery(() => db.wallets.toArray(), [], [])
  const pockets = useLiveQuery(() => db.pockets.toArray(), [], [])
  const categories = useLiveQuery(() => db.categories.toArray(), [], [])

  const handleCompleteReminder = async (id: string, note: string) => {
    setProcessingId(id)
    try {
      await triggerReminderPayment(id)
      toast.success(`Completed reminder payment: ${note}`)
    } catch (err) {
      console.error(err)
      toast.error("Failed to complete reminder payment")
    } finally {
      setProcessingId(null)
    }
  }

  // Filter reminders vs auto-repeat templates
  const reminders = (schedules?.filter((s) => s.type === "bill") || []).sort(
    (a, b) => a.nextDueDate - b.nextDueDate
  )
  const templates = (schedules?.filter((s) => s.type === "repeat") || []).sort(
    (a, b) => a.nextDueDate - b.nextDueDate
  )

  const formatDateTime = (timestamp: number) => {
    const d = new Date(timestamp)
    const date = d.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })
    const time = d.toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
    })
    return `${date} · ${time}`
  }

  return (
    <div>
      {/* Sticky Header */}
      <PageHeader className="justify-between">
        <div className="flex items-center">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(-1)}
            className="-ml-2 h-10 w-10 shrink-0"
          >
            <ArrowLeft className="size-5" />
          </Button>
          <h1 className="ml-2 text-lg font-bold">Recurring & Reminders</h1>
        </div>
        <Button
          size="sm"
          className="cursor-pointer gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold"
          onClick={() =>
            navigate(
              `/reminders/new?type=${activeTab === "reminders" ? "bill" : "repeat"}`
            )
          }
        >
          <Plus className="size-4" />
          Add
        </Button>
      </PageHeader>

      <div className="p-4">
        {/* Segmented Tab Control */}
        <div className="mb-6 flex rounded-xl bg-muted p-1">
          <button
            type="button"
            onClick={() => setActiveTab("reminders")}
            className={cn(
              "flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg py-2.5 text-center text-sm font-semibold transition-all",
              activeTab === "reminders"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Receipt className="size-4" />
            Active Reminders ({reminders.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("templates")}
            className={cn(
              "flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg py-2.5 text-center text-sm font-semibold transition-all",
              activeTab === "templates"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Repeat className="size-4" />
            Auto-Repeats ({templates.length})
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === "reminders" ? (
          <div className="space-y-4">
            {reminders.length === 0 ? (
              <div className="flex min-h-[40vh] flex-col items-center justify-center p-6 text-center">
                <div className="mb-4 rounded-full bg-primary/10 p-4 text-primary">
                  <Receipt className="h-10 w-10" />
                </div>
                <h3 className="text-lg font-semibold text-foreground">
                  No active reminders
                </h3>
                <p className="max-w-xs text-sm text-muted-foreground">
                  Create a manual reminder from the New Transaction page to
                  track upcoming items.
                </p>
              </div>
            ) : (
              reminders.map((reminder) => {
                const p = pockets?.find((pk) => pk.id === reminder.pocketId)
                const w = wallets?.find((wl) => wl.id === p?.walletId)
                const c = categories?.find(
                  (cg) => cg.id === reminder.categoryId
                )
                const destP = pockets?.find(
                  (pk) => pk.id === reminder.destinationPocketId
                )
                const destW = wallets?.find((wl) => wl.id === destP?.walletId)

                return (
                  <div
                    key={reminder.id}
                    className="overflow-hidden rounded-2xl border bg-card p-4 shadow-sm transition-all hover:shadow-md"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        {/* Category Icon */}
                        <div className="flex flex-col items-center gap-1.5">
                          {reminder.transactionType !== "transfer" ? (
                            <div
                              className="flex size-10 shrink-0 items-center justify-center rounded-full text-base font-semibold"
                              style={{
                                backgroundColor: c?.color
                                  ? `${c.color}15`
                                  : "#6b728015",
                              }}
                            >
                              {c?.icon || "📦"}
                            </div>
                          ) : (
                            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blue-500/15 text-base font-semibold">
                              🔁
                            </div>
                          )}
                          <span className="text-[8px] leading-none font-bold text-muted-foreground uppercase">
                            {reminder.period}
                          </span>
                        </div>

                        <div>
                          <p className="text-sm font-semibold text-foreground">
                            {reminder.note ||
                              (reminder.transactionType === "transfer"
                                ? "Transfer"
                                : c?.name || "Expense")}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <WalletIcon className="size-3" />
                              {reminder.transactionType === "transfer"
                                ? `${w?.name} (${p?.name}) → ${destW?.name} (${destP?.name})`
                                : `${w?.name} (${p?.name})`}
                            </span>
                            <span>•</span>
                            <span className="flex items-center gap-1 font-medium text-amber-500 dark:text-amber-400">
                              <Calendar className="size-3" />
                              {reminder.period}
                            </span>
                          </div>
                          <p className="mt-2 text-xs font-medium text-muted-foreground">
                            Next due:{" "}
                            <span className="font-semibold text-foreground">
                              {formatDateTime(reminder.nextDueDate)}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-col items-end gap-3">
                        <span className="text-sm font-bold text-foreground">
                          Rp {formatCurrency(reminder.amount)}
                        </span>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="icon"
                            className="size-8 cursor-pointer"
                            onClick={() =>
                              navigate(`/reminders/edit/${reminder.id}`)
                            }
                          >
                            <Edit className="size-4" />
                          </Button>
                          <Button
                            size="icon"
                            className="h-8 w-8 cursor-pointer gap-1 rounded-lg"
                            disabled={processingId === reminder.id}
                            onClick={() =>
                              handleCompleteReminder(
                                reminder.id,
                                reminder.note || "Reminder"
                              )
                            }
                          >
                            {processingId === reminder.id ? (
                              "..."
                            ) : (
                              <Check className="size-4" />
                            )}
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {templates.length === 0 ? (
              <div className="flex min-h-[40vh] flex-col items-center justify-center p-6 text-center">
                <div className="mb-4 rounded-full bg-primary/10 p-4 text-primary">
                  <Repeat className="h-10 w-10" />
                </div>
                <h3 className="text-lg font-semibold text-foreground">
                  No auto-repeat items
                </h3>
                <p className="max-w-xs text-sm text-muted-foreground">
                  Set up automated transactions inside the New Transaction form
                  to make them record themselves!
                </p>
              </div>
            ) : (
              templates.map((template) => {
                const p = pockets?.find((pk) => pk.id === template.pocketId)
                const w = wallets?.find((wl) => wl.id === p?.walletId)
                const c = categories?.find(
                  (cg) => cg.id === template.categoryId
                )
                const destP = pockets?.find(
                  (pk) => pk.id === template.destinationPocketId
                )
                const destW = wallets?.find((wl) => wl.id === destP?.walletId)

                return (
                  <div
                    key={template.id}
                    className="overflow-hidden rounded-2xl border bg-card p-4 shadow-sm transition-all hover:shadow-md"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        {/* Category Icon */}
                        <div className="flex flex-col items-center gap-1.5">
                          {template.transactionType !== "transfer" ? (
                            <div
                              className="flex size-10 shrink-0 items-center justify-center rounded-full text-base font-semibold"
                              style={{
                                backgroundColor: c?.color
                                  ? `${c.color}15`
                                  : "#6b728015",
                              }}
                            >
                              {c?.icon || "📦"}
                            </div>
                          ) : (
                            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blue-500/15 text-base font-semibold">
                              🔁
                            </div>
                          )}
                          <span className="text-[8px] leading-none font-bold text-muted-foreground uppercase">
                            {template.period}
                          </span>
                        </div>

                        <div>
                          <p className="text-sm font-semibold text-foreground">
                            {template.note ||
                              (template.transactionType === "transfer"
                                ? "Transfer"
                                : c?.name || "Expense")}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <WalletIcon className="size-3" />
                              {template.transactionType === "transfer"
                                ? `${w?.name} (${p?.name}) → ${destW?.name} (${destP?.name})`
                                : `${w?.name} (${p?.name})`}
                            </span>
                            <span>•</span>
                            <span className="flex items-center gap-1 font-medium text-sky-500 dark:text-sky-400">
                              <Repeat className="size-3" />
                              {template.period}
                            </span>
                          </div>
                          <p className="mt-2 text-xs font-medium text-muted-foreground">
                            Next execution:{" "}
                            <span className="font-semibold text-foreground">
                              {formatDateTime(template.nextDueDate)}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-col items-end gap-3">
                        <span className="text-sm font-bold text-foreground">
                          Rp {formatCurrency(template.amount)}
                        </span>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="icon"
                            className="size-8 cursor-pointer"
                            onClick={() =>
                              navigate(`/reminders/edit/${template.id}`)
                            }
                          >
                            <Edit className="size-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        )}
      </div>
    </div>
  )
}
