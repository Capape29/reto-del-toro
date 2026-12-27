import { base, weekly } from "../data/rules.ts";
export const week = (day: number) => Math.min(6, Math.ceil(day / 7));
export const checks = (day: number) => [
  ...Object.entries(base),
  ...weekly.slice(0, week(day)).map((v, i) => [String(i + 1), v]),
];
export type Marks = Record<string, boolean>;
export const pending = (day: number, marks: Marks) =>
  checks(day).filter(([id]) => marks[id] !== true).length;
export function localDate(d = new Date()) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export function nextDay(day: number, last: string | null, today: string) {
  return last && last < today && day < 45 ? day + 1 : day;
}
export function canStamp(
  day: number,
  marks: Marks,
  last: string | null,
  today: string,
) {
  return (
    day >= 1 &&
    day <= 45 &&
    (!last || last < today) &&
    pending(day, marks) === 0
  );
}
export function streak(dates: string[], today: string) {
  const n = (s: string) => Date.parse(s + "T00:00:00Z") / 86400000;
  if (!dates.length || n(today) - n(dates[0]) > 1) return 0;
  let i = 1;
  while (i < dates.length && n(dates[i - 1]) - n(dates[i]) === 1) i++;
  return i;
}
