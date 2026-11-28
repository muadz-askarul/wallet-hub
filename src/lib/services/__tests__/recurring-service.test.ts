import "fake-indexeddb/auto"
import { describe, it, expect, beforeEach } from "vitest"
import { db, type Schedule } from "../../db"
import {
  processAutoRepeatTransactions,
  triggerReminderPayment,
} from "../recurring-service"
import { parseLocalDate } from "../../utils/date-calculator"

const addPocket = async () => {
  await db.pockets.add({
    id: "p1",
    walletId: "w1",
    name: "Pocket",
    createdAt: Date.now(),
    order: 0,
  })
}

const buildSchedule = (overrides: Partial<Schedule> = {}): Schedule => ({
  id: crypto.randomUUID(),
  type: "repeat",
  period: "Every Day",
  amount: 100,
  pocketId: "p1",
  transactionType: "expense",
  startDate: Date.now(),
  nextDueDate: Date.now(),
  isActive: 1,
  ...overrides,
})

const localDateString = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`

describe("processAutoRepeatTransactions", () => {
  beforeEach(async () => {
    await db.transactions.clear()
    await db.schedules.clear()
    await db.pockets.clear()
  })

  it("keeps the clock time when it advances a schedule", async () => {
    const due = new Date(Date.now() - 60_000)
    await addPocket()
    const schedule = buildSchedule({ nextDueDate: due.getTime() })
    await db.schedules.add(schedule)

    await processAutoRepeatTransactions()

    const updated = await db.schedules.get(schedule.id)
    const next = new Date(updated!.nextDueDate)
    expect(next.getTime()).toBeGreaterThan(due.getTime())
    expect(next.getHours()).toBe(due.getHours())
    expect(next.getMinutes()).toBe(due.getMinutes())
    expect(await db.transactions.count()).toBe(1)

    const [tx] = await db.transactions.toArray()
    expect(tx.date).toBe(due.getTime())
  })

  it("does not fire before its due time", async () => {
    const due = Date.now() + 60_000
    await addPocket()
    const schedule = buildSchedule({ nextDueDate: due })
    await db.schedules.add(schedule)

    await processAutoRepeatTransactions()

    expect(await db.transactions.count()).toBe(0)
    const updated = await db.schedules.get(schedule.id)
    expect(updated!.nextDueDate).toBe(due)
    expect(updated!.isActive).toBe(1)
  })

  it("still fires on the end day when the clock time is after midnight", async () => {
    const now = Date.now()
    const due = new Date(now - 60_000)
    await addPocket()
    const schedule = buildSchedule({
      nextDueDate: due.getTime(),
      endDate: parseLocalDate(localDateString(new Date(now))),
    })
    await db.schedules.add(schedule)

    await processAutoRepeatTransactions()

    // The due occurrence sits at the due clock time on its day, which is after
    // local midnight: an end date that only covered midnight would drop it.
    expect(await db.transactions.count()).toBeGreaterThanOrEqual(1)
    const updated = await db.schedules.get(schedule.id)
    expect(updated!.isActive).toBe(0)
  })
})

describe("triggerReminderPayment", () => {
  beforeEach(async () => {
    await db.transactions.clear()
    await db.schedules.clear()
    await db.pockets.clear()
  })

  it("keeps the reminder's clock time on its next occurrence", async () => {
    await addPocket()
    const schedule = buildSchedule({
      type: "bill",
      period: "Every Month",
      nextDueDate: new Date(2026, 4, 15, 9, 30).getTime(),
    })
    await db.schedules.add(schedule)

    await triggerReminderPayment(schedule.id)

    const updated = await db.schedules.get(schedule.id)
    const next = new Date(updated!.nextDueDate)
    expect(next.getMonth()).toBe(5) // June
    expect(next.getDate()).toBe(15)
    expect(next.getHours()).toBe(9)
    expect(next.getMinutes()).toBe(30)
    expect(await db.transactions.count()).toBe(1)
  })

  it("deactivates once the next occurrence passes the end day", async () => {
    await addPocket()
    const schedule = buildSchedule({
      type: "bill",
      period: "Every Month",
      nextDueDate: new Date(2026, 4, 15, 9, 30).getTime(),
      endDate: parseLocalDate("2026-05-31"),
    })
    await db.schedules.add(schedule)

    await triggerReminderPayment(schedule.id)

    const updated = await db.schedules.get(schedule.id)
    expect(updated!.isActive).toBe(0)
  })
})
