import { describe, it, expect } from "vitest"
import type { Category } from "@/lib/db"
import { nextCategoryOrder, sortCategoriesByOrder } from "../category-order"

const category = (id: string, name: string, order: number): Category => ({
  id,
  name,
  type: "expense",
  order,
})

/** A row restored from a backup taken before sequences existed. */
const legacyCategory = (id: string, name: string): Category =>
  ({ id, name, type: "expense" }) as Category

describe("sortCategoriesByOrder", () => {
  it("sorts by the manual sequence", () => {
    const sorted = sortCategoriesByOrder([
      category("c", "Third", 2),
      category("a", "First", 0),
      category("b", "Second", 1),
    ])

    expect(sorted.map((c) => c.name)).toEqual(["First", "Second", "Third"])
  })

  it("does not mutate the input array", () => {
    const input = [category("b", "Second", 1), category("a", "First", 0)]
    sortCategoriesByOrder(input)
    expect(input.map((c) => c.name)).toEqual(["Second", "First"])
  })

  it("puts categories without a sequence last, tie-broken by name", () => {
    const sorted = sortCategoriesByOrder([
      legacyCategory("b", "Beta"),
      category("c", "Zed", 0),
      legacyCategory("a", "Alpha"),
    ])

    expect(sorted.map((c) => c.name)).toEqual(["Zed", "Alpha", "Beta"])
  })
})

describe("nextCategoryOrder", () => {
  it("appends after the highest sequence", () => {
    expect(
      nextCategoryOrder([
        category("a", "A", 0),
        category("c", "C", 5),
        category("b", "B", 2),
      ])
    ).toBe(6)
  })

  it("starts at zero for an empty type", () => {
    expect(nextCategoryOrder([])).toBe(0)
  })
})
