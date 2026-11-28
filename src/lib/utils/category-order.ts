import type { Category } from "@/lib/db"

/**
 * Sorts categories by their manual sequence. Categories restored from a backup
 * taken before sequences existed have no `order`, so they fall to the end and
 * are tie-broken by name.
 */
export function sortCategoriesByOrder(categories: Category[]): Category[] {
  return [...categories].sort((a, b) => {
    const aOrder = a.order ?? Number.POSITIVE_INFINITY
    const bOrder = b.order ?? Number.POSITIVE_INFINITY
    if (aOrder !== bOrder) return aOrder - bOrder
    return a.name.localeCompare(b.name)
  })
}

/** The next sequence value that appends a category to the end of its type. */
export function nextCategoryOrder(categories: Category[]): number {
  if (categories.length === 0) return 0
  return Math.max(...categories.map((c) => c.order ?? -1)) + 1
}
