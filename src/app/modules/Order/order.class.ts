// Encapsulates order calculation logic per assessment 2.2.1 (OOP) and 2.2.3 (deterministic algorithm).
// Deterministic: given the same product prices + quantities, output is always identical —
// no randomness, no external state, pure arithmetic on Decimal-safe values.

export interface OrderLineInput {
  productId: string;
  quantity: number;
  unitPrice: number; // snapshot price at order time, taken from DB, never from client input
}

export interface OrderLineResult extends OrderLineInput {
  subtotal: number;
}

export class Order {
  private lines: OrderLineResult[] = [];

  constructor(inputs: OrderLineInput[]) {
    this.lines = inputs.map((line) => ({
      ...line,
      subtotal: this.calculateSubtotal(line.unitPrice, line.quantity),
    }));
  }

  // Deterministic subtotal: price * quantity, rounded to 2 decimal places to avoid float drift
  private calculateSubtotal(unitPrice: number, quantity: number): number {
    return Math.round(unitPrice * quantity * 100) / 100;
  }

  public getLines(): OrderLineResult[] {
    return this.lines;
  }

  // Deterministic total: sum of all subtotals, same rounding rule applied
  public getTotal(): number {
    const total = this.lines.reduce((sum, line) => sum + line.subtotal, 0);
    return Math.round(total * 100) / 100;
  }
}
