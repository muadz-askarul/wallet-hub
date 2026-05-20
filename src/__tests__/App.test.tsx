import { describe, it, expect, vi } from "vitest"
import { render, screen, waitFor } from "@testing-library/react"
import App from "../App"

vi.mock("@/lib/providers/app-lock-provider", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/lib/providers/app-lock-provider")>()
  return {
    ...actual,
    useAppLock: () => ({
      isOnboarded: true,
      isLocked: false,
      isStorageAvailable: true,
      isInitialized: true,
    }),
  }
})

describe("App Routing", () => {
  it("renders bottom navigation items", async () => {
    render(<App />)
    await waitFor(
      () => {
        expect(
          screen.getByRole("link", { name: /dashboard/i })
        ).toBeInTheDocument()
      },
      { timeout: 3000 }
    )
    expect(
      screen.getByRole("link", { name: /transactions/i })
    ).toBeInTheDocument()
    expect(screen.getByRole("link", { name: /wallet/i })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: /settings/i })).toBeInTheDocument()
  })
})
