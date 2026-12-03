const items = [3, 1, 2];

export const last = items.at(-1);
export const sorted = items.toSorted();
export const found = items.findLast((item) => item > 1);
export const own = Object.hasOwn({ a: 1 }, "a");
export const url = new URL("https://example.com");
export const params = new URLSearchParams("a=1");
export const Params = URLSearchParams;
export const date = new Intl.DateTimeFormat("ko").format(0);
export const money = new Intl.NumberFormat("ko", { style: "currency", currency: "KRW" });
