const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
export const MINUS = "−";

export function toBengaliDigits(s: string): string {
  return s.replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}

export function toLatinDigits(s: string): string {
  return s
    .replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

/** South Asian grouping: 1234567 -> 12,34,567 */
export function groupIndian(digits: string): string {
  if (digits.length <= 3) return digits;
  const tail = digits.slice(-3);
  let head = digits.slice(0, -3);
  const parts: string[] = [];
  while (head.length > 2) {
    parts.unshift(head.slice(-2));
    head = head.slice(0, -2);
  }
  if (head) parts.unshift(head);
  return `${parts.join(",")},${tail}`;
}

export interface MoneyOptions {
  bengali?: boolean;
  symbol?: boolean;
  showSign?: boolean;
}

export function formatMoney(poisha: number, opts: MoneyOptions = {}): string {
  const { bengali = true, symbol = true, showSign = false } = opts;
  const negative = poisha < 0;
  const abs = Math.round(Math.abs(poisha));
  const taka = Math.floor(abs / 100);
  const paisa = abs % 100;

  let out = groupIndian(String(taka));
  if (paisa > 0) out += `.${String(paisa).padStart(2, "0")}`;
  if (bengali) out = toBengaliDigits(out);

  let prefix = "";
  if (negative) prefix = MINUS;
  else if (showSign) prefix = "+";
  if (symbol) prefix += "৳ ";
  return prefix + out;
}

/** Parses user input ("১,২৫০.৫০", "1250.50", "৳ 1250") into poisha. */
export function parseAmount(input: string): number {
  const latin = toLatinDigits(input)
    .replace(/৳/g, "")
    .replace(/,/g, "")
    .replace(/\s/g, "");
  if (!/^\d*(\.\d{0,2})?$/.test(latin) || latin === "" || latin === ".") return NaN;
  return Math.round(Number(latin) * 100);
}

const BN_MONTHS = [
  "জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন",
  "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর",
];
const EN_MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

export function formatDate(iso: string, bengali = true): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  const day = bengali ? toBengaliDigits(String(d)) : String(d);
  return `${day} ${bengali ? BN_MONTHS[m - 1] : EN_MONTHS[m - 1]} ${bengali ? toBengaliDigits(String(y)) : y}`;
}

export function todayISO(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function monthRange(year: number, month: number): { from: string; to: string } {
  const pad = (n: number) => String(n).padStart(2, "0");
  const last = new Date(year, month, 0).getDate();
  return {
    from: `${year}-${pad(month)}-01`,
    to: `${year}-${pad(month)}-${pad(last)}`,
  };
}
