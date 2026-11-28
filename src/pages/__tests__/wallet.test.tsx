import { describe, it, expect, beforeEach, afterEach } from "vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { BrowserRouter } from "react-router-dom"
import { WalletPage } from "../wallet"
import { db } from "@/lib/db"

describe("WalletPage", () => {
  afterEach(cleanup)

  beforeEach(async () => {
    await db.transactions.clear()
    await db.pockets.clear()
    await db.wallets.clear()
  })

  it("renders wallet page with add button", () => {
    render(
      <BrowserRouter>
        <WalletPage />
      </BrowserRouter>
    )
    expect(
      screen.getByRole("heading", { name: /^wallets$/i })
    ).toBeInTheDocument()
    expect(screen.getByText("No wallets configured.")).toBeInTheDocument()
  })

  it("links a wallet header to its filtered transactions", async () => {
    await db.wallets.add({
      id: "w1",
      name: "Cash",
      type: "normal",
      createdAt: Date.now(),
      order: 0,
    })

    render(
      <BrowserRouter>
        <WalletPage />
      </BrowserRouter>
    )

    const link = await screen.findByRole("link", { name: /cash/i })
    expect(link).toHaveAttribute("href", "/transactions?walletId=w1")
  })
})
