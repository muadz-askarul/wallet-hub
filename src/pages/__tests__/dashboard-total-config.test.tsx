import { describe, it, expect, beforeEach } from "vitest"
import { render, screen, fireEvent, waitFor } from "@testing-library/react"
import { DashboardTotalConfigPage } from "../dashboard-total-config"
import { db } from "@/lib/db"
import { BrowserRouter } from "react-router-dom"
import "fake-indexeddb/auto"

describe("DashboardTotalConfigPage", () => {
  beforeEach(async () => {
    await db.wallets.clear()
    await db.pockets.clear()
    await db.settings.clear()

    await db.settings.add({
      id: "user_settings",
      darkMode: false,
      currency: "Rp",
      isOnboarded: true,
      excludedPocketIds: [],
      excludedWalletIds: [],
    })

    await db.wallets.add({
      id: "w1",
      name: "Main Wallet",
      type: "normal",
      createdAt: Date.now(),
      order: 0,
    })

    await db.pockets.add({
      id: "p1",
      walletId: "w1",
      name: "Cash",
      createdAt: Date.now(),
      order: 0,
    })
  })

  it("renders wallets and pockets", async () => {
    render(
      <BrowserRouter>
        <DashboardTotalConfigPage />
      </BrowserRouter>
    )

    await waitFor(() => {
      expect(screen.getByText("Main Wallet")).toBeInTheDocument()
      expect(screen.getByText("Cash")).toBeInTheDocument()
    })
  })

  it("toggles pocket inclusion", async () => {
    render(
      <BrowserRouter>
        <DashboardTotalConfigPage />
      </BrowserRouter>
    )

    await waitFor(() => screen.getByText("Cash"))

    const switches = screen.getAllByRole("switch")
    // Wallet switch is first, Pocket switch is second
    const pocketSwitch = switches[1]

    fireEvent.click(pocketSwitch)

    await waitFor(async () => {
      const settings = await db.settings.get("user_settings")
      expect(settings?.excludedPocketIds).toContain("p1")
    })
  })
})
