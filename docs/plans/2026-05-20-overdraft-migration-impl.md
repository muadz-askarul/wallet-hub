# Overdraft Feature Migration Implementation Plan

> **For Antigravity:** REQUIRED WORKFLOW: Use `.agent/workflows/execute-plan.md` to execute this plan in single-flow mode.

**Goal:** Move overdraft warnings from a global dialog on the Wallet page to a contextual banner on the Transactions page, driven by a shared service.

**Architecture:** Centralize overdraft logic in a new `pocket-service.ts`. The Wallet page will use this to show indicators, while the Transactions page will use it to display a month-aware warning banner.

**Tech Stack:** React, Dexie (IndexedDB), Tailwind CSS v4, Lucide Icons.

---

### Task 1: Create Shared Pocket Service

**Files:**
- Create: `src/lib/services/pocket-service.ts`

**Step 1: Create the service with `getPocketOverdraft` logic**

```typescript
import { db } from "../db"
import { getPocketBalance } from "./transaction-service"

export interface OverdraftInfo {
  total: number
  diff: number
}

export async function getPocketOverdraft(
  pocketId: string,
  targetDate: Date
): Promise<OverdraftInfo | null> {
  const balance = await getPocketBalance(pocketId)
  
  const endOfMonth = new Date(
    targetDate.getFullYear(),
    targetDate.getMonth() + 1,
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

  const totalOutgoing = schedules.reduce((acc, s) => {
    if (
      s.pocketId === pocketId &&
      (s.transactionType === "expense" || s.transactionType === "transfer")
    ) {
      return acc + s.amount
    }
    return acc
  }, 0)

  const totalIncoming = schedules.reduce((acc, s) => {
    const isIncome =
      s.pocketId === pocketId && s.transactionType === "income"
    const isTransferIn =
      s.destinationPocketId === pocketId &&
      s.transactionType === "transfer"
    if (isTransferIn || isIncome) {
      return acc + s.amount
    }
    return acc
  }, 0)

  const projectedBalance = balance + totalIncoming - totalOutgoing

  if (projectedBalance < 0) {
    return {
      total: totalOutgoing - totalIncoming,
      diff: Math.abs(projectedBalance),
    }
  }
  return null
}
```

**Step 2: Commit**

```bash
git add src/lib/services/pocket-service.ts
git commit -m "feat(service): add pocket overdraft calculation service"
```

---

### Task 2: Refactor Wallet Page

**Files:**
- Modify: `src/pages/wallet.tsx`

**Step 1: Update `useLiveQuery` to use `getPocketOverdraft`**

Replace the inline overdraft calculation with a call to the new service.

**Step 2: Remove Overdraft Dialog and related state**

Delete `overdraftInfo` state, `onShowOverdraft` prop from `SortableWallet`, and the `Dialog` component at the bottom of the file.

**Step 3: Update pocket row action**

Ensure clicking the pocket row (or alert icon) navigates to the transactions page with the pocket filter.

**Step 4: Commit**

```bash
git add src/pages/wallet.tsx
git commit -m "refactor(wallet): remove overdraft dialog and use shared service"
```

---

### Task 3: Create Overdraft Banner Component

**Files:**
- Create: `src/components/pocket-overdraft-banner.tsx`

**Step 1: Implement the banner component**

```tsx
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
```

**Step 2: Commit**

```bash
git add src/components/pocket-overdraft-banner.tsx
git commit -m "feat(ui): add PocketOverdraftBanner component"
```

---

### Task 4: Integrate Banner into Transactions Page

**Files:**
- Modify: `src/pages/transactions.tsx`

**Step 1: Fetch overdraft info in `useLiveQuery`**

Update the data fetching logic to include overdraft information for the active pocket and selected month.

**Step 2: Render the banner**

Place `<PocketOverdraftBanner />` below the pocket filter chip if overdraft info exists.

**Step 3: Commit**

```bash
git add src/pages/transactions.tsx
git commit -m "feat(transactions): display overdraft banner when pocket is in overdraft"
```
