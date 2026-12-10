export function generateOrderNumber(seq: number): string {
  const year = new Date().getFullYear();
  return `KR-${year}-${String(seq).padStart(4, '0')}`;
}
