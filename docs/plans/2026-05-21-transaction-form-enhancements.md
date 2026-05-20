# Transaction Form Enhancements Implementation Plan

> **For Antigravity:** REQUIRED WORKFLOW: Use `.agent/workflows/execute-plan.md` to execute this plan in single-flow mode.

**Goal:** Improve transaction form usability by ordering pockets, reducing selection item heights, and adding recurring details.

**Architecture:** 
1. Update `PocketSelectionSheet` query logic to sort pockets by wallet order then pocket order.
2. Modify `transaction-form.tsx` styling to reduce vertical padding on selection triggers.
3. Refactor `Repeat` button in `transaction-form.tsx` to include a descriptive label for recurring settings.

**Tech Stack:** React, Tailwind CSS, Dexie (IndexedDB), Lucide Icons.

---

### Task 1: Order Pockets in Selection Sheet

**Files:**
- Modify: `src/components/pocket-selection-sheet.tsx`

**Step 1: Update `pocketsData` query to sort by wallet and pocket order**

```typescript
// src/components/pocket-selection-sheet.tsx
// Around line 36
  const pocketsData = useLiveQuery(
    async () => {
      const ps = await db.pockets.filter((p) => !p.deletedAt).toArray()
      const ws = await db.wallets.toArray()
      ws.sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      
      ps.sort((a, b) => {
        const wA = ws.find(w => w.id === a.walletId);
        const wB = ws.find(w => w.id === b.walletId);
        const wOrderA = ws.indexOf(wA!);
        const wOrderB = ws.indexOf(wB!);
        if (wOrderA !== wOrderB) return wOrderA - wOrderB;
        return (a.order ?? 0) - (b.order ?? 0);
      })

      const list: PocketWithBalance[] = []
      for (const p of ps) {
        if (p.id === excludePocketId) continue
        const balance = await getPocketBalance(p.id)
        const walletName = ws.find((w) => w.id === p.walletId)?.name || "Wallet"
        list.push({
          id: p.id,
          name: p.name,
          walletName,
          balance,
        })
      }
      return list
    },
    [excludePocketId], // Removed wallets from deps as we fetch it inside
    []
  )
```

**Step 2: Commit**

```bash
git add src/components/pocket-selection-sheet.tsx
git commit -m "refactor: order pockets by wallet and pocket order in selection sheet"
```

---

### Task 2: Reduce Height of Selection Items

**Files:**
- Modify: `src/pages/transaction-form.tsx`

**Step 1: Reduce padding on pocket selection trigger**

```tsx
// src/pages/transaction-form.tsx
// Around line 377
<button
  type="button"
  onClick={() => setPocketSheetOpen(true)}
  className="flex w-full items-center justify-between rounded-xl border bg-card px-4 py-1.5 text-left transition-colors hover:bg-muted"
>
```

**Step 2: Reduce padding on destination pocket selection trigger**

```tsx
// src/pages/transaction-form.tsx
// Around line 403
<button
  type="button"
  onClick={() => setDestPocketSheetOpen(true)}
  className="flex w-full items-center justify-between rounded-xl border bg-card px-4 py-1.5 text-left transition-colors hover:bg-muted"
>
```

**Step 3: Reduce padding on category selection trigger**

```tsx
// src/pages/transaction-form.tsx
// Around line 431
<button
  type="button"
  onClick={() => setCategorySheetOpen(true)}
  className="flex w-full items-center justify-between rounded-xl border bg-card px-4 py-1.5 text-left transition-colors hover:bg-muted"
>
```

**Step 4: Commit**

```bash
git add src/pages/transaction-form.tsx
git commit -m "style: reduce height of pocket and category selection triggers"
```

---

### Task 3: Add Recurring Label under Repeat Icon

**Files:**
- Modify: `src/pages/transaction-form.tsx`

**Step 1: Refactor Repeat button to include label**

```tsx
// src/pages/transaction-form.tsx
// Around line 343
{(!id || isScheduleMode) && (
  <div className="flex flex-col items-center gap-1">
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={cn(
        "h-10 w-10 shrink-0 rounded-xl",
        isRecurring && "text-primary"
      )}
      onClick={handleOpenRepeatSheet}
    >
      <Repeat
        className={cn(
          "size-5",
          isRecurring && "animate-spin-once"
        )}
      />
    </Button>
    {isRecurring && (
      <div className="flex flex-col items-center text-[10px] leading-tight font-medium text-primary">
        <span className="capitalize">{recurringType === "bill" ? "reminder" : "repeat"}</span>
        <span className="whitespace-nowrap">{recurringPeriod}</span>
      </div>
    )}
  </div>
)}
```

**Step 2: Adjust flex container gap to accommodate the label**

Ensure the parent `div` has `items-center` (it already does) and check if `gap-2` is sufficient.

**Step 3: Commit**

```bash
git add src/pages/transaction-form.tsx
git commit -m "feat: add recurring type and period label under repeat icon"
```

---

### Task 4: Final Validation

**Step 1: Run typecheck**

Run: `bun run typecheck`

**Step 2: Run lint**

Run: `bun run lint`

**Step 3: Commit and Finish**

```bash
git commit -m "chore: final polish and validation"
```
