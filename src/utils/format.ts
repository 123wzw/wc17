export function formatTime(timestamp: number): string {
  const date = new Date(timestamp);
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  const seconds = date.getSeconds().toString().padStart(2, '0');
  return `${hours}:${minutes}:${seconds}`;
}

export function formatNumber(num: number): string {
  return num.toLocaleString('en-US');
}

export function formatPrice(price: number): string {
  return `$${price.toFixed(2)}`;
}

export function formatPercent(value: number, withSign: boolean = true): string {
  const sign = withSign && value > 0 ? '+' : '';
  return `${sign}${value.toFixed(2)}%`;
}
