import { describe, it, expect, beforeEach } from "vitest"
import { db } from "../../db"
import { getPocketOverdraft } from "../pocket-service"
import "fake-indexeddb/auto"

describe("Pocket Service", () => {
  beforeEach(async () => {
    await db.transactions.clear()
    await db.pockets.clear()
    await db.schedules.clear()
  })

  it("should return null if no overdraft is projected", async () => {
    const pocketId = "p1"
    await db.pockets.add({
      id: pocketId,
      name: "Test Pocket",
      walletId: "w1",
      initialBalance: 1000,
      createdAt: Date.now(),
      order: 0,
    })

    const info = await getPocketOverdraft(pocketId, new Date())
    expect(info).toBeNull()
  })

  it("should calculate overdraft based on schedules", async () => {
    const pocketId = "p1"
    await db.pockets.add({
      id: pocketId,
      name: "Test Pocket",
      walletId: "w1",
      initialBalance: 100,
      createdAt: Date.now(),
      order: 0,
    })

    const now = new Date()
    const nextDue = new Date(now.getFullYear(), now.getMonth(), 15).getTime()

    await db.schedules.add({
      id: "s1",
      pocketId,
      amount: 500,
      transactionType: "expense",
      type: "bill",
      period: "Every Month",
      startDate: Date.now(),
      nextDueDate: nextDue,
      isActive: 1,
    })

    const info = await getPocketOverdraft(pocketId, now)
    expect(info).not.toBeNull()
    expect(info?.total).toBe(500)
    expect(info?.diff).toBe(400) // 100 - 500 = -400
  })
})
