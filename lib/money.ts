// One place for the shop's money rule, identical to finalize_invoice in the database:
//   price the customer pays  =  part cost  +  profit
//   profit                   =  my share (technician_pct %)  +  the shop's share
const r2 = (n: number) => Math.round(n * 100) / 100;
export const split = (price: number, cost: number, pct: number) => {
  const profit = r2(price - cost), mine = r2((profit * pct) / 100);
  return { price: r2(price), cost: r2(cost), profit, mine, shop: r2(profit - mine), loss: profit < 0, pct };
};

/** What a ticket has cost so far: parts taken from stock + direct costs (reversals are negative rows, so they cancel out). */
export function costLines(moves: any[], costs: any[]) {
  const undone = new Set(costs.filter(c => c.reverses).map(c => c.reverses));
  const lines = [
    ...moves.filter(m => m.kind === 'consume' || m.kind === 'return').map(m => ({ id: 'm' + m.id, label: `${m.parts?.name ?? 'قطعة'} × ${Math.abs(m.qty)}`, amount: r2(-m.qty * Number(m.unit_cost)), removable: false, src: 'مخزن' })),
    ...costs.filter(c => !c.reverses && !undone.has(c.id)).map(c => ({ id: c.id, label: c.description, amount: Number(c.amount), removable: true, src: 'تكلفة' })),
  ];
  const sum = r2(moves.filter(m => m.kind === 'consume' || m.kind === 'return').reduce((s, m) => s + -m.qty * Number(m.unit_cost), 0) + costs.reduce((s, c) => s + Number(c.amount), 0));
  return { lines, sum };
}
