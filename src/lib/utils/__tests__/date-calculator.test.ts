import { describe, it, expect } from "vitest"
import {
  calculateNextDueDate,
  endOfLocalDay,
  parseLocalDate,
} from "../date-calculator"

describe("calculateNextDueDate", () => {
  it("Every Day", () => {
    const start = new Date(2026, 4, 1) // May 1
    const next = calculateNextDueDate(start, "Every Day")
    expect(next.getDate()).toBe(2)
  })

  it("Weekdays advances on weekend", () => {
    const friday = new Date(2026, 4, 8) // Friday, May 8
    const next = calculateNextDueDate(friday, "Weekdays")
    expect(next.getDay()).toBe(1) // Monday, May 11
  })

  it("The end of the month handles different lengths", () => {
    const endJan = new Date(2026, 0, 31) // Jan 31
    const next = calculateNextDueDate(endJan, "The end of the month")
    expect(next.getDate()).toBe(28) // Feb 28
  })

  it("keeps the clock time across every period", () => {
    const start = new Date(2026, 4, 1, 9, 30) // May 1, 09:30
    const periods = [
      "Every Day",
      "Weekdays",
      "Weekend",
      "Every Week",
      "Every 2 Weeks",
      "Every 4 Weeks",
      "Every Month",
      "Every 2 Month",
      "Every 3 Month",
      "Every 4 Month",
      "Every 6 Month",
      "Anually",
    ]

    for (const period of periods) {
      const next = calculateNextDueDate(start, period)
      expect(next.getHours()).toBe(9)
      expect(next.getMinutes()).toBe(30)
    }
  })

  it("The end of the month keeps the clock time", () => {
    const endJan = new Date(2026, 0, 31, 9, 30) // Jan 31, 09:30
    const next = calculateNextDueDate(endJan, "The end of the month")
    expect(next.getMonth()).toBe(1) // February
    expect(next.getDate()).toBe(28)
    expect(next.getHours()).toBe(9)
    expect(next.getMinutes()).toBe(30)
  })
})

describe("parseLocalDate", () => {
  it("parses a date-only value as local midnight", () => {
    const d = new Date(parseLocalDate("2026-12-31"))
    expect(d.getFullYear()).toBe(2026)
    expect(d.getMonth()).toBe(11)
    expect(d.getDate()).toBe(31)
    expect(d.getHours()).toBe(0)
    expect(d.getMinutes()).toBe(0)
  })
})

describe("endOfLocalDay", () => {
  it("returns the final millisecond of the local day", () => {
    const d = new Date(endOfLocalDay(parseLocalDate("2026-12-31")))
    expect(d.getDate()).toBe(31)
    expect(d.getHours()).toBe(23)
    expect(d.getMinutes()).toBe(59)
    expect(d.getSeconds()).toBe(59)
    expect(d.getMilliseconds()).toBe(999)
  })

  it("covers a 09:00 occurrence on the same day", () => {
    const end = endOfLocalDay(parseLocalDate("2026-12-31"))
    const nineAm = new Date(2026, 11, 31, 9, 0).getTime()
    expect(nineAm).toBeLessThanOrEqual(end)
  })
})
