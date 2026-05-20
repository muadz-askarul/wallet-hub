# Application UI Refinements & Fixes Implementation Plan

> **For Antigravity:** REQUIRED WORKFLOW: Use `.agent/workflows/execute-plan.md` to execute this plan in single-flow mode.

**Goal:** Improve navigation, fix calculation bugs, and refine UI consistency across Dashboard, Transaction, Reminder, and Wallet pages.

**Architecture:** 
1. Update `DashboardPage` and `TransactionGroup` for better navigation and transfer visibility.
2. Fix calculation logic in `TransactionsPage` `useLiveQuery`.
3. Enhance `RemindersPage` and `TransactionFormPage` for smarter defaults and better visual feedback.
4. Update `WalletPage` and other components to use standard Tailwind typography.

**Tech Stack:** React, Dexie, Tailwind CSS v4, Lucide Icons.

---

### Task 1: Dashboard Navigation Enhancements

**Files:**
- Modify: `src/pages/dashboard.tsx`

**Step 1: Wrap total amount in a Link**
Wrap the `AutoTextSize` displaying the total balance in a `Link` to `/settings/dashboard-total`.

**Step 2: Make reminder cards interactive**
Wrap the reminder card content (excluding the action button) in a `Link` to `/reminders/edit/${reminder.id}`.

**Step 3: Commit**
`git commit -m "feat(dashboard): improve navigation for total balance and reminders"`

---

### Task 2: Transaction Page Fixes & Enhancements

**Files:**
- Modify: `src/pages/transactions.tsx`
- Modify: `src/components/transaction-group.tsx`

**Step 1: Fix balance calculation in `useLiveQuery`**
Update the income/expense summation to correctly handle transfers relative to the filtered pocket.

**Step 2: Enrich transfer data**
In `useLiveQuery`, fetch and include `destinationPocketName` for transfer transactions.

**Step 3: Update TransactionGroup UI**
- Change arbitrary `text-[14px]` to `text-sm`.
- If `tx.type === 'transfer'`, show `[Pocket] → [Destination]` in the subtitle.

**Step 4: Commit**
`git commit -m "fix(transactions): correct balance calculation and improve transfer visibility"`

---

### Task 3: Reminder Page Improvements

**Files:**
- Modify: `src/pages/reminders.tsx`
- Modify: `src/pages/transaction-form.tsx`

**Step 1: Smart "Add" button logic**
Pass `type=bill` or `type=repeat` based on the active tab in `RemindersPage`.

**Step 2: Update `TransactionFormPage` defaults**
Read the `type` query param to initialize `recurringType` and set a default `recurringPeriod` if needed.

**Step 3: Add period indicators in `RemindersPage`**
Add a small text label (8px/text-[8px]) below the `Calendar`/`Repeat` icons.

**Step 4: Commit**
`git commit -m "feat(reminders): add smart add logic and period indicators"`

---

### Task 4: Wallet Page Typography & Cleanup

**Files:**
- Modify: `src/pages/wallet.tsx`

**Step 1: Update typography**
Change wallet name and amount font size to `text-sm` (14px).

**Step 2: Tailwind cleanup**
Convert any remaining arbitrary `text-[...]` values to standard Tailwind classes.

**Step 3: Commit**
`git commit -m "style(wallet): standardize typography and cleanup tailwind classes"`
