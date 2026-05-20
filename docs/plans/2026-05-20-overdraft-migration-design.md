# Design: Overdraft Feature Migration

Move overdraft warnings from a global dialog on the Wallet page to a contextual banner on the Transactions page.

## 1. Shared Logic (Service)

Create `src/lib/services/pocket-service.ts` to centralize overdraft calculations.

```typescript
export interface OverdraftInfo {
  total: number // Total outgoing - total incoming schedules
  diff: number  // Amount projected to be below zero
}

/**
 * Calculates overdraft for a pocket based on current balance and schedules
 * up to the end of the specified month.
 */
export async function getPocketOverdraft(
  pocketId: string, 
  targetDate: Date
): Promise<OverdraftInfo | null> {
  // 1. Get current balance
  const balance = await getPocketBalance(pocketId);
  
  // 2. Define end of target month
  const endOfMonth = new Date(
    targetDate.getFullYear(),
    targetDate.getMonth() + 1,
    0, 23, 59, 59, 999
  ).getTime();

  // 3. Get active schedules due by end of month
  // NOTE: This currently only checks the 'nextDueDate'. 
  const schedules = await db.schedules
    .where("isActive").equals(1)
    .and(s => s.nextDueDate <= endOfMonth)
    .toArray();

  // 4. Calculate projections
  // ... (logic from wallet.tsx)
  
  if (projectedBalance < 0) {
    return {
      total: totalOutgoing - totalIncoming,
      diff: Math.abs(projectedBalance)
    };
  }
  return null;
}
```

## 2. Wallet Page Changes

- **Indicator:** The red alert icon beside the pocket name remains.
- **Action:** Clicking the pocket row (or the icon) navigates to `/transactions?pocketId=xxx`.
- **Cleanup:** Remove the `Dialog` component and the `overdraftInfo` state.
- **Data:** Still uses `getPocketOverdraft` for the *current* month to show the red indicator.

## 3. Transactions Page Changes

- **Banner Placement:** Immediately below the "Pocket Filter Chip".
- **Banner Logic:**
  - Only shows if `activePocket` is set and `getPocketOverdraft` returns info for the `currentDate` (selected month).
- **Banner UI:**
  - `bg-destructive/10`, `border-destructive/20`.
  - Content: "Projected to go below zero by end of [Month]."
  - Values: Upcoming schedules and Shortfall amount.

## 4. UI Design

```tsx
<div className="rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-sm animate-in fade-in slide-in-from-top-2">
  <div className="flex items-center gap-2 text-destructive font-semibold mb-2">
    <AlertCircle className="size-4" />
    Overdraft Warning
  </div>
  <p className="text-muted-foreground mb-3 leading-tight">
    Projected to go below zero by the end of {monthName}.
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
```

Does this design look right to you?
