export function calculateNextDueDate(currentDate: Date, period: string): Date {
  const next = new Date(currentDate)

  switch (period) {
    case "Every Day":
      next.setDate(next.getDate() + 1)
      break
    case "Weekdays":
      next.setDate(next.getDate() + 1)
      while (next.getDay() === 0 || next.getDay() === 6) {
        next.setDate(next.getDate() + 1)
      }
      break
    case "Weekend":
      next.setDate(next.getDate() + 1)
      while (next.getDay() >= 1 && next.getDay() <= 5) {
        next.setDate(next.getDate() + 1)
      }
      break
    case "Every Week":
      next.setDate(next.getDate() + 7)
      break
    case "Every 2 Weeks":
      next.setDate(next.getDate() + 14)
      break
    case "Every 4 Weeks":
      next.setDate(next.getDate() + 28)
      break
    case "Every Month":
      next.setMonth(next.getMonth() + 1)
      break
    case "The end of the month": {
      // Last day of the following month, keeping the schedule's clock time.
      const lastDay = new Date(next.getFullYear(), next.getMonth() + 2, 0)
      lastDay.setHours(
        next.getHours(),
        next.getMinutes(),
        next.getSeconds(),
        next.getMilliseconds()
      )
      return lastDay
    }
    case "Every 2 Month":
      next.setMonth(next.getMonth() + 2)
      break
    case "Every 3 Month":
      next.setMonth(next.getMonth() + 3)
      break
    case "Every 4 Month":
      next.setMonth(next.getMonth() + 4)
      break
    case "Every 6 Month":
      next.setMonth(next.getMonth() + 6)
      break
    case "Anually":
    case "Annually":
      next.setMonth(next.getMonth() + 12)
      break
    default:
      next.setDate(next.getDate() + 1)
  }
  return next
}

/**
 * Parses a `YYYY-MM-DD` value as local midnight of that day.
 * `new Date("YYYY-MM-DD")` would parse it as UTC, shifting the day in most
 * timezones.
 */
export function parseLocalDate(dateStr: string): number {
  const [year, month, day] = dateStr.split("-").map(Number)
  if (!year || !month || !day) return new Date(dateStr).getTime()
  return new Date(year, month - 1, day).getTime()
}

/** The final millisecond of the local day containing `value`. */
export function endOfLocalDay(value: number | Date): number {
  const d = value instanceof Date ? value : new Date(value)
  return new Date(
    d.getFullYear(),
    d.getMonth(),
    d.getDate(),
    23,
    59,
    59,
    999
  ).getTime()
}
