/** How the server will divide one payment: the chosen installment first, then the oldest. `open` is oldest first. */
export function spreadPreview(
  open: { id: string; installmentNumber: number; dueDate: string; remainingAmount: number | string }[],
  amount: number,
  firstId?: string | null,
) {
  const ordered = [...open].sort((a, b) => Number(b.id === firstId) - Number(a.id === firstId))
  let cents = Math.round(amount * 100) // whole cents, so nothing drifts
  const parts: { id: string; number: number; dueDate: string; amount: number }[] = []
  for (const i of ordered) {
    const take = Math.min(cents, Math.round(Number(i.remainingAmount) * 100))
    if (take > 0) parts.push({ id: i.id, number: i.installmentNumber, dueDate: i.dueDate, amount: take / 100 })
    cents -= Math.max(take, 0)
  }
  return { parts, left: Math.max(cents, 0) / 100 }
}
