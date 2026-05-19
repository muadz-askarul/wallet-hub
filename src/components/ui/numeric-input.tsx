import * as React from "react"
import { Input } from "@/components/ui/input"

export interface NumericInputProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "onChange" | "value"
> {
  value?: number | string
  onValueChange?: (value: string) => void
  locale?: string
}

export const NumericInput = React.forwardRef<
  HTMLInputElement,
  NumericInputProps
>(({ value, onValueChange, locale = "id-ID", ...props }, ref) => {
  const formatter = React.useMemo(
    () =>
      new Intl.NumberFormat(locale, {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      }),
    [locale]
  )

  const decimalSeparator = React.useMemo(() => {
    return (
      new Intl.NumberFormat(locale)
        .formatToParts(1.1)
        .find((part) => part.type === "decimal")?.value || "."
    )
  }, [locale])

  const formatValue = React.useCallback(
    (val: number | string | undefined) => {
      if (val === undefined || val === null || val === "") return ""
      const num = typeof val === "number" ? val : parseFloat(val)
      if (isNaN(num)) return ""

      // If ends with a decimal separator, we should keep it during typing
      const str = val.toString()
      const hasDecimal = str.includes(".") || str.includes(decimalSeparator)

      if (hasDecimal) {
        const parts = str.split(/[.,]/)
        const integerPart = parts[0]
        const decimalPart = parts[1] || ""

        const formattedInt = formatter.format(parseFloat(integerPart) || 0)
        // If we are currently typing decimal, the above format might round it if we just use num.
        // We want to preserve the decimal part as the user types it.
        return `${formattedInt}${decimalSeparator}${decimalPart.substring(0, 2)}`
      }

      return formatter.format(num)
    },
    [formatter, decimalSeparator]
  )

  const [displayValue, setDisplayValue] = React.useState(formatValue(value))

  // Sync external value changes if they differ from what we expect
  React.useEffect(() => {
    setDisplayValue(formatValue(value))
  }, [value, formatValue])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target.value
    const isNegative = input.startsWith("-")

    // Allow only numbers and the decimal separator
    const cleanRegex = new RegExp(`[^0-9${decimalSeparator}]`, "g")
    const rawValue = input.replace(cleanRegex, "")

    if (!rawValue) {
      setDisplayValue(isNegative ? "-" : "")
      onValueChange?.("")
      return
    }

    const parts = rawValue.split(decimalSeparator)
    const integerPart = parts[0]
    const decimalPart = parts.length > 1 ? parts[1].substring(0, 2) : null

    // For display, format the integer part and append decimal if present
    const formattedInt = formatter.format(parseInt(integerPart, 10) || 0)
    const newDisplay =
      (isNegative ? "-" : "") +
      formattedInt +
      (decimalPart !== null ? decimalSeparator + decimalPart : "")

    setDisplayValue(newDisplay)

    // For logical value, always use dot as decimal separator
    const logicalValue =
      (isNegative ? "-" : "") +
      integerPart +
      (decimalPart !== null ? "." + decimalPart : "")
    onValueChange?.(logicalValue)
  }

  return (
    <Input
      {...props}
      ref={ref}
      type="text"
      inputMode="numeric"
      value={displayValue}
      onChange={handleChange}
    />
  )
})

NumericInput.displayName = "NumericInput"
