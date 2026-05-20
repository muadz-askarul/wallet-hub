# Design: Application UI Refinements & Fixes

Comprehensive updates to improve navigation, fix calculation bugs, and refine UI consistency.

## 1. Dashboard Enhancements

### Navigation Improvements
- **Reminder Cards:** Wrap the entire card (excluding the 'Pay' button) in a `Link` to `/reminders/edit/${reminder.id}`.
- **Total Amount:** Wrap the main balance display in a `Link` to `/settings/dashboard-total`.

## 2. Transaction Page & Group

### Balance Calculation (Bug Fix)
- **Problem:** Currently, transfers are ignored in the income/expense summary on the filtered transaction page.
- **Solution:** In `useLiveQuery`, if a pocket filter is active:
  - `tx.type === 'transfer' && tx.pocketId === pocketIdFilter` → Count as **Expense** (Outgoing).
  - `tx.type === 'transfer' && tx.destinationPocketId === pocketIdFilter` → Count as **Income** (Incoming).

### Transfer Visibility
- **Enriched Data:** Include `destinationPocketName` and `destinationWalletName` in the transaction query.
- **UI:** In `TransactionGroup`, if `tx.type === 'transfer'`, change the subtitle from just the pocket name to `[Source] → [Destination]`.

## 3. Reminder Page

### Smart "Add" Logic
- **Action:** Passing `defaultType=bill` or `defaultType=repeat` as a query parameter when clicking "Add".
- **Form Default:** `TransactionFormPage` will initialize `recurringType` and `recurringPeriod` based on these params. If `defaultType=bill`, it will default to a "Manual Reminder" (bill) with a default period (e.g., "Every Month").

### UI Refinements
- **Indicators:** Add a small text label (max 8px) directly below the `Calendar`/`Repeat` icons indicating the period (e.g., "Monthly", "Weekly").

## 4. Wallet Page UI

### Typography
- **Wallet Name:** Change font size from `text-lg` to `text-sm` (14px).
- **Wallet Balance:** Change font size to `text-sm` (14px).

## 5. Implementation Standards
- **Tailwind-First:** Convert remaining arbitrary values (e.g., `text-[14px]`) to standard Tailwind utility classes (`text-sm`, `text-xs`, etc.).

---

**Does this design look right to you?** I will start by implementing the Dashboard and Transaction page fixes first.
