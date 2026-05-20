# Dashboard Total Configuration Implementation Plan

> **For Antigravity:** REQUIRED WORKFLOW: Use `.agent/workflows/execute-plan.md` to execute this plan in single-flow mode.

**Goal:** Allow users to frequently configure which wallets/pockets are included in the Dashboard total balance via a dedicated page accessible from the Dashboard summary card.

**Architecture:** 
1. Store exclusion lists in `db.settings`.
2. Add `/settings/dashboard-total` route.
3. Update `DashboardPage` to filter calculation based on these settings.
4. Enhance Dashboard UI to make the summary card interactible with a clear icon cue.

**Tech Stack:** React, Dexie, Tailwind CSS v4, Lucide Icons.

---

### Task 1: Update Data Model

**Files:**
- Modify: `src/lib/db.ts`

**Step 1: Update `Settings` interface**
Add `excludedPocketIds` and `excludedWalletIds` optional fields.

```typescript
export interface Settings {
  id: "user_settings"
  // ... existing fields
  excludedPocketIds?: string[]
  excludedWalletIds?: string[]
}
```

**Step 2: Commit**
`git commit -m "feat(db): add dashboard exclusion fields to settings"`

---

### Task 2: Create Configuration Page

**Files:**
- Create: `src/pages/dashboard-total-config.tsx`

**Step 1: Implement the selection UI**
List wallets with their pockets, using switches or checkboxes to toggle inclusion. 
- Handle wallet-level toggle (toggles all pockets).
- Handle pocket-level toggle.
- Save changes to `db.settings`.

**Step 2: Commit**
`git commit -m "feat(pages): add dashboard total configuration page"`

---

### Task 3: Update Routing

**Files:**
- Modify: `src/App.tsx`

**Step 1: Import and add the new route**
Add `/settings/dashboard-total` route.

**Step 2: Commit**
`git commit -m "feat(routing): add route for dashboard total configuration"`

---

### Task 4: Update Dashboard Calculation

**Files:**
- Modify: `src/pages/dashboard.tsx`

**Step 1: Retrieve settings in `useLiveQuery`**
Fetch `user_settings` and use the exclusion lists to filter the pocket balance summation.

**Step 2: Update summary card UI**
- Wrap the summary card in a button or make it a clickable `div`.
- Add a `SlidersHorizontal` icon to the top-right of the card.
- Add hover/active states for interactivity.
- Navigate to `/settings/dashboard-total` on click.

**Step 3: Commit**
`git commit -m "feat(dashboard): integrate total configuration and update UI"`

---

### Task 5: Update Settings Page

**Files:**
- Modify: `src/pages/settings.tsx`

**Step 1: Add entry point in Preferences section**
Add a link to the "Dashboard Total" configuration.

**Step 2: Commit**
`git commit -m "feat(settings): add link to dashboard total configuration"`
