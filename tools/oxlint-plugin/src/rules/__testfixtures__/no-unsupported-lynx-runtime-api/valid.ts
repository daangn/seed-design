const items = [3, 1, 2];

export const last = items[items.length - 1];
export const sorted = [...items].sort();
export const own = Object.prototype.hasOwnProperty.call({ a: 1 }, "a");
export const number = new Intl.NumberFormat("ko").format(1000);
export const date = (i18n: { date: (value: number) => string }) => i18n.date(0);

export function shadowed(URL: new (value: string) => unknown, Intl: { DateTimeFormat(): void }) {
  Intl.DateTimeFormat();
  return new URL("https://example.com");
}

export type Query = URLSearchParams;
