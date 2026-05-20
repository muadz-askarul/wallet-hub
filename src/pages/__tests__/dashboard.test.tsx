import { describe, it, expect } from "vitest"
import { render, screen } from "@testing-library/react"
import { DashboardPage } from "../dashboard"
import { BrowserRouter } from "react-router-dom"

describe("DashboardPage", () => {
  it("renders assets, liabilities, and total sections", () => {
    render(
      <BrowserRouter>
        <DashboardPage />
      </BrowserRouter>
    )
    expect(screen.getByText("Assets")).toBeInTheDocument()
    expect(screen.getByText("Liabilities")).toBeInTheDocument()
    expect(screen.getByText("Recent Transactions")).toBeInTheDocument()
  })
})
