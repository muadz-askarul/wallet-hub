# Design: Total Balance Configuration

Enable users to select which wallets and pockets contribute to the total balance shown on the Dashboard.

## 1. Data Model

Update the `Settings` interface in `src/lib/db.ts` to store the IDs of excluded pockets or wallets.

```typescript
export interface Settings {
  // ... existing fields
  excludedPocketIds?: string[]
  excludedWalletIds?: string[]
}
```

## 2. Dashboard Entry Point

Make the **Assets/Liabilities card** interactible.

- **Visual Cue:** Add a subtle `Settings` or `Filter` icon (e.g., `SlidersHorizontal`) in the top-right of the card or an "Edit" hint.
- **Interaction:** Tapping anywhere on the card navigates to `/settings/dashboard-total`.
- **UI State:** When filters are active (some items excluded), show a small badge or "Filtered" indicator on the card.

## 3. Configuration Page (`/settings/dashboard-total`)

A dedicated page listing all Wallets and Pockets with checkboxes/switches.

- **Hierarchy:**
  - **Wallet Header:** Toggling the Wallet header toggles all its Pockets.
  - **Pocket Row:** Individual toggle for specific pockets.
- **Behavior:**
  - Real-time save to `db.settings`.
  - Clear "Select All" / "Deselect All" options.

## 4. Proposed Approaches

### Option A: The "Direct Card" Entry (Recommended)
- **Dashboard:** The Assets/Liabilities card gets a "Settings" icon and a hover/active state (bg change) to show it's clickable.
- **Pros:** Keeps the top-right of the dashboard header free for other actions; puts the settings exactly where the data is displayed.
- **Cons:** Might require 1-2 taps to realize it's clickable (fixed by icons/tooltips).

### Option B: The "Header Button" Entry
- **Dashboard:** Add a `SlidersHorizontal` icon button to the top-right of the Dashboard header (beside the currency amount).
- **Pros:** Immediately obvious as a "Configuration" action.
- **Cons:** Adds more elements to the header area.

### Option C: The "Settings Only" Entry
- **Settings:** Only accessible via the Settings page.
- **Pros:** Cleanest UI.
- **Cons:** Fails the "frequent use" requirement.

---

**My Recommendation:** **Option A** with a clear icon cue. It associates the configuration directly with the Assets/Liabilities breakdown.

Does this design and the recommended approach look right to you?
