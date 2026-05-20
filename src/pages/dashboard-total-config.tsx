import { useLiveQuery } from "dexie-react-hooks"
import { db } from "@/lib/db"
import { PageHeader } from "@/components/ui/page-header"
import { Switch } from "@/components/ui/switch"
import { ChevronLeft, Wallet } from "lucide-react"
import { useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"

export function DashboardTotalConfigPage() {
  const navigate = useNavigate()

  const data = useLiveQuery(async () => {
    const wallets = await db.wallets.toArray()
    const pockets = await db.pockets.filter((p) => !p.deletedAt).toArray()
    const settings = await db.settings.get("user_settings")

    return {
      wallets: wallets.sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
      pockets: pockets.sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
      excludedPocketIds: settings?.excludedPocketIds ?? [],
      excludedWalletIds: settings?.excludedWalletIds ?? [],
    }
  })

  const {
    wallets = [],
    pockets = [],
    excludedPocketIds = [],
    excludedWalletIds = [],
  } = data || {}

  const toggleWallet = async (walletId: string, isExcluded: boolean) => {
    const walletPockets = pockets.filter((p) => p.walletId === walletId)
    const newExcludedWalletIds = isExcluded
      ? [...excludedWalletIds, walletId]
      : excludedWalletIds.filter((id) => id !== walletId)

    // When a wallet is excluded, all its pockets should also be excluded for consistency
    let newExcludedPocketIds = [...excludedPocketIds]
    if (isExcluded) {
      const pocketIdsToAdd = walletPockets
        .map((p) => p.id)
        .filter((id) => !newExcludedPocketIds.includes(id))
      newExcludedPocketIds = [...newExcludedPocketIds, ...pocketIdsToAdd]
    } else {
      newExcludedPocketIds = newExcludedPocketIds.filter(
        (id) => !walletPockets.some((p) => p.id === id)
      )
    }

    await db.settings.update("user_settings", {
      excludedWalletIds: newExcludedWalletIds,
      excludedPocketIds: newExcludedPocketIds,
    })
  }

  const togglePocket = async (pocketId: string, isExcluded: boolean) => {
    const newExcludedPocketIds = isExcluded
      ? [...excludedPocketIds, pocketId]
      : excludedPocketIds.filter((id) => id !== pocketId)

    // Check if we should update the wallet status
    const pocket = pockets.find((p) => p.id === pocketId)
    if (pocket) {
      const walletPockets = pockets.filter(
        (p) => p.walletId === pocket.walletId
      )
      const allPocketsExcluded = walletPockets.every((p) =>
        newExcludedPocketIds.includes(p.id)
      )
      const anyPocketIncluded = walletPockets.some(
        (p) => !newExcludedPocketIds.includes(p.id)
      )

      let newExcludedWalletIds = [...excludedWalletIds]
      if (
        allPocketsExcluded &&
        !newExcludedWalletIds.includes(pocket.walletId)
      ) {
        newExcludedWalletIds.push(pocket.walletId)
      } else if (
        anyPocketIncluded &&
        newExcludedWalletIds.includes(pocket.walletId)
      ) {
        newExcludedWalletIds = newExcludedWalletIds.filter(
          (id) => id !== pocket.walletId
        )
      }

      await db.settings.update("user_settings", {
        excludedPocketIds: newExcludedPocketIds,
        excludedWalletIds: newExcludedWalletIds,
      })
    }
  }

  return (
    <div>
      <PageHeader>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            className="size-8"
            onClick={() => navigate(-1)}
          >
            <ChevronLeft className="size-5" />
          </Button>
          <h1 className="text-lg font-semibold">Total Balance Calculation</h1>
        </div>
      </PageHeader>

      <div className="p-4">
        <p className="mb-6 text-sm leading-relaxed text-muted-foreground">
          Select which wallets and pockets should contribute to the total
          balance shown on your dashboard.
        </p>

        <div className="space-y-6">
          {wallets.map((wallet) => (
            <div
              key={wallet.id}
              className="overflow-hidden rounded-xl border bg-card shadow-sm"
            >
              {/* Wallet Row */}
              <div className="flex items-center justify-between border-b bg-muted/30 px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="flex size-8 items-center justify-center rounded-full border bg-background">
                    <Wallet className="size-4 text-muted-foreground" />
                  </div>
                  <span className="text-sm font-bold">{wallet.name}</span>
                </div>
                <Switch
                  checked={!excludedWalletIds.includes(wallet.id)}
                  onCheckedChange={(checked) =>
                    toggleWallet(wallet.id, !checked)
                  }
                />
              </div>

              {/* Pockets List */}
              <div className="divide-y">
                {pockets
                  .filter((p) => p.walletId === wallet.id)
                  .map((pocket) => (
                    <div
                      key={pocket.id}
                      className="flex items-center justify-between px-4 py-3"
                    >
                      <span className="text-sm font-medium text-muted-foreground">
                        {pocket.name}
                      </span>
                      <Switch
                        checked={!excludedPocketIds.includes(pocket.id)}
                        onCheckedChange={(checked) =>
                          togglePocket(pocket.id, !checked)
                        }
                      />
                    </div>
                  ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
