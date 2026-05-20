# Pocket Filtered Transactions Implementation Plan

> **For Antigravity:** REQUIRED WORKFLOW: Use `.agent/workflows/execute-plan.md` to execute this plan in single-flow mode.

**Goal:** Enhance transaction management by preserving pocket filters in query parameters across pages and pre-filling the transaction form when adding from a filtered view.

**Architecture:** 
- Use `useSearchParams` in `RootLayout` to pass `pocketId` to the "New Transaction" page.
- Update `TransactionFormPage` to initialize the pocket from query parameters and navigate back to the filtered list.
- Add direct transaction entry points in `WalletPage` for specific pockets.

**Tech Stack:** React 19, React Router 7, Dexie.js, Tailwind CSS v4.

---

### Task 1: Update `RootLayout` to preserve `pocketId`

**Files:**
- Modify: `src/components/root-layout.tsx`

**Step 1: Update imports and read search params**

Add `useSearchParams` to imports and destructure it in `RootLayout`.

**Step 2: Update Plus button navigation**

Modify `GestureButton` `onTap` and `swipeActions` to append `pocketId` if present.

```tsx
const [searchParams] = useSearchParams();
const pocketId = searchParams.get("pocketId");
const newTxPath = pocketId ? `/transactions/new?pocketId=${pocketId}` : "/transactions/new";

// ... in GestureButton ...
onTap={() => navigate(newTxPath)}
// ...
onSwipe: () => navigate(newTxPath),
```

**Step 3: Commit**

```bash
git add src/components/root-layout.tsx
git commit -m "feat(nav): preserve pocketId query param in root layout plus button"
```

### Task 2: Update `TransactionFormPage` for pre-filling and navigation

**Files:**
- Modify: `src/pages/transaction-form.tsx`

**Step 1: Read `pocketId` from search params**

```tsx
const pocketIdParam = searchParams.get("pocketId");
```

**Step 2: Initialize `pocketId` state**

Update `useState` for `pocketId` to use `pocketIdParam` as initial value.

```tsx
const [pocketId, setPocketId] = useState<string | undefined>(pocketIdParam || undefined)
```

**Step 3: Update `handleSave` to navigate back with filter**

Update the success navigation logic to include `pocketId` in the path if it was originally provided.
Also, change "Continue" behavior to go back as requested (or ensure it preserves the filter).
Wait, "when the transaction is created by saving or continue, it will go back to transaction page with filter on".

```tsx
const backPath = pocketIdParam ? `/transactions?pocketId=${pocketIdParam}` : "/transactions";
// ... in handleSave ...
if (isContinue) {
  // If user wants it to go back even on continue
  navigate(backPath, { replace: true });
} else {
  navigate(backPath, { replace: true });
}
```

**Step 4: Commit**

```bash
git add src/pages/transaction-form.tsx
git commit -m "feat(tx): pre-fill pocket from query param and return to filtered list"
```

### Task 3: Update `WalletPage` with direct transaction triggers

**Files:**
- Modify: `src/pages/wallet.tsx`

**Step 1: Update `SortableWallet` to include a Plus button for each pocket**

Change the pocket row structure to include a `Plus` button that navigates to `/transactions/new?pocketId=...`.

**Step 2: Commit**

```bash
git add src/pages/wallet.tsx
git commit -m "feat(wallet): add direct transaction trigger for each pocket"
```

### Task 4: Update `TransactionsPage` header

**Files:**
- Modify: `src/pages/transactions.tsx`

**Step 1: Add a Plus button to PageHeader when filtered**

If `pocketIdFilter` is active, show a Plus button in the header that goes to `/transactions/new?pocketId=...`.

**Step 2: Commit**

```bash
git add src/pages/transactions.tsx
git commit -m "feat(transactions): add new transaction button to header when filtered"
```
