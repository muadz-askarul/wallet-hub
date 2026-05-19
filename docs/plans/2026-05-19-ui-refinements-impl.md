# UI Refinements Implementation Plan

> **For Antigravity:** REQUIRED WORKFLOW: Use `.agent/workflows/execute-plan.md` to execute this plan in single-flow mode.

**Goal:** Fix mobile UI issues identified in screenshots and implement requested UX refinements for better ergonomics and clarity.

**Architecture:**

- Refactor `TransactionGroup` layout to stack daily totals, preventing horizontal overlap.
- Adjust `AutoTextSize` constraints across the app for better readability.
- Update `NumericInput` parsing logic to support decimals.
- Enhance `WalletPage` with more descriptive overdraft warnings.

**Tech Stack:** React 19, TypeScript, Tailwind CSS v4, Lucide React, Dexie.

---

### Task 1: Dashboard UI Refinements (This component is deleted and replaced by auto-text-size library)

**Files:**

- Modify: `src/pages/dashboard.tsx`

**Step 1: Update Total Amount Style**
Ensure total balance is large, white, and scales correctly.

```tsx
// src/pages/dashboard.tsx
<AutoTextSize
  className="font-bold tracking-tight text-white"
  minSizeRem={1}
  maxSizeRem={3.5}
>
  Rp {formatCurrency(data.total)}
</AutoTextSize>
```

**Step 2: Commit**

```bash
git add src/pages/dashboard.tsx
git commit -m "style(dashboard): improve total amount visibility and scaling"
```

---

### Task 2: Transaction Card Refinements (Shared Component)

**Files:**

- Modify: `src/components/transaction-group.tsx`

**Step 1: Refactor Group Header**
Stack income and expense vertically to avoid crowding the date on mobile. Increase date size to 1rem.

**Step 2: Refactor Transaction Row**

- Hide category name.
- Set amount max-width to 25%.
- Increase `minSizeRem` for amounts to `0.65rem`.
- Improve spacing between icon and note.

**Step 3: Commit**

```bash
git add src/components/transaction-group.tsx
git commit -m "style(transactions): declutter card layout and fix mobile crowding"
```

---

### Task 3: PIN Form Light Mode Fixes

**Files:**

- Modify: `src/components/pin-input-form.tsx`
- Modify: `src/components/pin-creation-form.tsx`

**Step 1: Improve contrast for light mode**
Ensure number buttons have strong borders and text color in light mode.

```tsx
className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-border bg-card text-2xl font-bold text-foreground transition-all hover:bg-muted active:scale-95 shadow-sm"
```

**Step 2: Commit**

```bash
git add src/components/pin-input-form.tsx src/components/pin-creation-form.tsx
git commit -m "style(pin): fix button contrast and size for light mode"
```

---

### Task 4: Wallet Page & Overdraft Features

**Files:**

- Modify: `src/pages/wallet.tsx`

**Step 1: Fix negative balance colors**
Ensure wallet/pocket totals turn red (`text-destructive`) when negative.

**Step 2: Refine Overdraft Warning**
Ensure the calculation is robust (Current Balance - Remaining Monthly Schedules).

**Step 3: Commit**

```bash
git add src/pages/wallet.tsx
git commit -m "feat(wallet): robust overdraft warnings and negative balance styling"
```

---

### Task 5: Reminders Page Refinements

**Files:**

- Modify: `src/pages/reminders.tsx`

**Step 1: Remove 'Pay' labels**
Simplify action buttons to icon-only. Ensure they are ordered by due date (Task 1 & 6 from user).

**Step 2: Commit**

```bash
git add src/pages/reminders.tsx
git commit -m "style(reminders): icon-only actions and strict date ordering"
```

---

### Task 6: Numeric Input Decimal Support

**Files:**

- Modify: `src/components/ui/numeric-input.tsx`

**Step 1: Update parser and formatter**
Allow input of `.` or `,` depending on locale and preserve 2 decimal places in the logical value.

**Step 2: Commit**

```bash
git add src/components/ui/numeric-input.tsx
git commit -m "feat(ui): support decimal input in NumericInput"
```

---

### Task 7: Verification

**Step 1: Build check**

```bash
bun run build
```

**Step 2: Lint check**

```bash
bun run lint
```
