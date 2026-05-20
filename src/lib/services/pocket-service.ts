import { db } from "../db"
import { getPocketBalance } from "./transaction-service"

export interface OverdraftInfo {
  total: number
  diff: number
}

export async function getPocketOverdraft(
  pocketId: string,
  targetDate: Date
): Promise<OverdraftInfo | null> {
  const balance = await getPocketBalance(pocketId)
  
  const endOfMonth = new Date(
    targetDate.getFullYear(),
    targetDate.getMonth() + 1,
    0,
    23,
    59,
    59,
    999
  ).getTime()

  const schedules = await db.schedules
    .where("isActive")
    .equals(1)
    .and((s) => s.nextDueDate <= endOfMonth)
    .toArray()

  const totalOutgoing = schedules.reduce((acc, s) => {
    if (
      s.pocketId === pocketId &&
      (s.transactionType === "expense" || s.transactionType === "transfer")
    ) {
      return acc + s.amount
    }
    return acc
  }, 0)

  const totalIncoming = schedules.reduce((acc, s) => {
    const isIncome =
      s.pocketId === pocketId && s.transactionType === "income"
    const isTransferIn =
      s.destinationPocketId === pocketId &&
      s.transactionType === "transfer"
    if (isTransferIn || isIncome) {
      return acc + s.amount
    }
    return acc
  }, 0)

  const projectedBalance = balance + totalIncoming - totalOutgoing

  if (projectedBalance < 0) {
    return {
      total: totalOutgoing - totalIncoming,
      diff: Math.abs(projectedBalance),
    }
  }
  return null
}
