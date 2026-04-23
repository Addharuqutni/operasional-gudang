export function formatQty(value: number) {
  return `${value.toLocaleString("id-ID")} pcs`;
}

export function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}
