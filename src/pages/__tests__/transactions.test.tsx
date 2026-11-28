import { describe, it, expect, beforeEach, afterEach } from "vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import { TransactionsPage } from "../transactions"
import { db } from "@/lib/db"

const at = Date.now()

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <TransactionsPage />
    </MemoryRouter>
  )

describe("TransactionsPage wallet filter", () => {
  afterEach(cleanup)

  beforeEach(async () => {
    await db.transactions.clear()
    await db.pockets.clear()
    await db.wallets.clear()
    await db.categories.clear()

    await db.wallets.bulkAdd([
      { id: "w1", name: "Cash", type: "normal", createdAt: at, order: 0 },
      { id: "w2", name: "Bank", type: "normal", createdAt: at, order: 1 },
    ])

    await db.pockets.bulkAdd([
      { id: "p1", walletId: "w1", name: "Cash A", createdAt: at, order: 0 },
      { id: "p2", walletId: "w1", name: "Cash B", createdAt: at, order: 1 },
      { id: "p3", walletId: "w2", name: "Bank A", createdAt: at, order: 0 },
    ])

    await db.categories.bulkAdd([
      { id: "c1", name: "Food", type: "expense", order: 0 },
      { id: "c2", name: "Salary", type: "income", order: 0 },
    ])

    await db.transactions.bulkAdd([
      {
        id: "t1",
        type: "expense",
        amount: 10,
        date: at,
        note: "Groceries",
        pocketId: "p1",
        categoryId: "c1",
      },
      {
        id: "t2",
        type: "expense",
        amount: 20,
        date: at,
        note: "Other wallet",
        pocketId: "p3",
        categoryId: "c1",
      },
      {
        id: "t3",
        type: "income",
        amount: 30,
        date: at,
        note: "Pay",
        pocketId: "p2",
        categoryId: "c2",
      },
      {
        id: "t4",
        type: "transfer",
        amount: 50,
        date: at,
        note: "Move out",
        pocketId: "p1",
        destinationPocketId: "p3",
      },
      {
        id: "t5",
        type: "transfer",
        amount: 40,
        date: at,
        note: "Internal move",
        pocketId: "p1",
        destinationPocketId: "p2",
      },
    ])
  })

  it("shows only transactions touching the wallet", async () => {
    renderAt("/transactions?walletId=w1")

    expect(await screen.findByText("Groceries")).toBeInTheDocument()
    expect(await screen.findByText("Pay")).toBeInTheDocument()
    expect(await screen.findByText("Move out")).toBeInTheDocument()
    expect(await screen.findByText("Internal move")).toBeInTheDocument()
    expect(screen.queryByText("Other wallet")).not.toBeInTheDocument()
  })

  it("shows a wallet chip that can clear the filter", async () => {
    renderAt("/transactions?walletId=w1")

    expect(await screen.findByText("Cash")).toBeInTheDocument()
    expect(
      await screen.findByRole("button", { name: /clear filter/i })
    ).toBeInTheDocument()
  })

  it("does not count a transfer inside the wallet as income or expense", async () => {
    renderAt("/transactions?walletId=w1")

    // Expense: Groceries 10 + Move out 50 = 60. The internal 40 is excluded.
    expect(await screen.findByText("60,00")).toBeInTheDocument()
    // Income: Pay 30.
    expect(await screen.findByText("30,00")).toBeInTheDocument()
  })
})
