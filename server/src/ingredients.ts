import type { ShoppingItem } from "./shopping.js";

export type Ingredient = { amount?: number; unit?: string; name: string };

// What the list shows: one item, or several items with the same name together.
export type ShoppingRow = { text: string; bought: boolean; items: ShoppingItem[] };

// "one" is also the name of the unit. A "singular" form counts as 1 when it has no amount: "כוס סוכר".
type Unit = { one: string; many: string; singular?: string[]; other?: string[] };

const UNITS: Unit[] = [
  { one: "גרם", many: "גרם", other: ["גרמים", "גר", "גר'", "ג'"] },
  { one: "קילו", many: "קילו", singular: ["קילוגרם", 'ק"ג'], other: ["קג"] },
  { one: "מ״ל", many: "מ״ל", other: ['מ"ל', "מל", "מיליליטר"] },
  { one: "ליטר", many: "ליטר", other: ["ליטרים"] },
  { one: "כוס", many: "כוסות" },
  { one: "כף", many: "כפות" },
  { one: "כפית", many: "כפיות" },
  { one: "חבילה", many: "חבילות", singular: ["חבילת"], other: ["חב'"] },
  { one: "קופסה", many: "קופסאות", singular: ["קופסא", "קופסת"], other: ["קופסות"] },
  { one: "שקית", many: "שקיות" },
  { one: "צרור", many: "צרורות" },
  { one: "שן", many: "שיניים", other: ["שיני"] },
  { one: "פרוסה", many: "פרוסות", singular: ["פרוסת"] },
];

const NUMBER_WORDS: Record<string, number> = Object.fromEntries(
  [
    ["אחת", "אחד"],
    ["שתי", "שני", "שתיים", "שניים"],
    ["שלוש", "שלושה"],
    ["ארבע", "ארבעה"],
    ["חמש", "חמישה"],
    ["שש", "שישה"],
    ["שבע", "שבעה"],
    ["שמונה"],
    ["תשע", "תשעה"],
    ["עשר", "עשרה"],
  ].flatMap((words, index) => words.map((word) => [word, index + 1])),
);
const FRACTION_WORDS: Record<string, number> = { חצי: 1 / 2, רבע: 1 / 4, שליש: 1 / 3 };
const TWO_WORD_FRACTIONS: Record<string, number> = {
  "שלושת רבעי": 3 / 4,
  "שלושה רבעים": 3 / 4,
  "שני שליש": 2 / 3,
  "שני שלישים": 2 / 3,
};
const FRACTION_SIGNS: Record<string, number> = { "½": 1 / 2, "¼": 1 / 4, "¾": 3 / 4, "⅓": 1 / 3, "⅔": 2 / 3 };

const plainQuotes = (text: string) => text.replace(/[״“”]/g, '"').replace(/[׳’‘]/g, "'");

function findUnit(word: string | undefined): { unit: string; singular: boolean } | null {
  if (word === undefined) return null;
  const plain = plainQuotes(word);
  for (const { one, many, singular = [], other = [] } of UNITS) {
    if (plain === plainQuotes(one) || singular.includes(plain)) return { unit: one, singular: true };
    if (plain === many || other.includes(plain)) return { unit: one, singular: false };
  }
  return null;
}

// "½" or "1/2".
function parseFraction(word: string | undefined): number | undefined {
  if (word === undefined) return undefined;
  if (word in FRACTION_SIGNS) return FRACTION_SIGNS[word];
  const match = /^(\d+)\/([1-9]\d*)$/.exec(word);
  return match ? Number(match[1]) / Number(match[2]) : undefined;
}

// "וחצי", as in "כוס וחצי".
function parseAndFraction(word: string | undefined): number | undefined {
  return word?.startsWith("ו") ? FRACTION_WORDS[word.slice(1)] : undefined;
}

// Reads an amount from the first words, and says how many words it took.
function parseAmount(words: string[]): { amount: number; length: number } | null {
  const pair = TWO_WORD_FRACTIONS[words.slice(0, 2).join(" ")];
  if (pair !== undefined) return { amount: pair, length: 2 };

  const first = words[0] ?? "";
  const fraction = parseFraction(first) ?? FRACTION_WORDS[first];
  if (fraction !== undefined) return { amount: fraction, length: 1 };

  const isNumber = /^\d+(\.\d+|,\d{1,2})?$/.test(first);
  const whole = isNumber ? Number(first.replace(",", ".")) : NUMBER_WORDS[first];
  if (whole === undefined) return null;
  // "1 1/2" or "2 וחצי".
  const extra = Number.isInteger(whole) ? (parseFraction(words[1]) ?? parseAndFraction(words[1])) : undefined;
  return extra === undefined ? { amount: whole, length: 1 } : { amount: whole + extra, length: 2 };
}

// Splits "חצי כוס סוכר" into an amount, a unit and a name. Text that does not fit is all name.
export function parseIngredient(text: string): Ingredient {
  const clean = text.trim().replace(/\s+/g, " ");
  const words = clean
    .replace(/^(\d+)([½¼¾⅓⅔])/, "$1 $2") // 1½
    .replace(/^([\d.,/]+|[½¼¾⅓⅔])(?=\p{L})/u, "$1 ") // 200גרם
    .split(" ");

  const parsed = parseAmount(words);
  let amount = parsed?.amount;
  let rest = words.slice(parsed?.length ?? 0);
  let unit: string | undefined;

  const found = findUnit(rest[0]);
  // With nothing after it, the word is the thing to buy: "2 כוסות".
  if (found && rest.length > 1 && (amount !== undefined || found.singular)) {
    const extra = parseAndFraction(rest[1]);
    let afterUnit = rest.slice(extra === undefined ? 1 : 2);
    if (afterUnit[0] === "של") afterUnit = afterUnit.slice(1);
    if (afterUnit.length > 0) {
      unit = found.unit;
      amount = (amount ?? 1) + (extra ?? 0);
      rest = afterUnit;
    }
  }

  const name = rest.join(" ");
  // For example "4", or "2 - 3 עגבניות".
  if (!/^["'״׳(]?\p{L}/u.test(name)) return { name: clean };
  return { amount, unit, name };
}

function formatNumber(amount: number): string {
  const whole = Math.floor(amount + 0.005);
  const sign = Object.keys(FRACTION_SIGNS).find((key) => Math.abs(amount - whole - FRACTION_SIGNS[key]) < 0.005);
  if (sign) return whole === 0 ? sign : `${whole}${sign}`;
  return String(Number(amount.toFixed(2)));
}

function formatAmount(amount: number, unitName: string | undefined): string {
  const unit = UNITS.find(({ one }) => one === unitName);
  if (!unit) return formatNumber(amount);
  return `${formatNumber(amount)} ${amount > 1 ? unit.many : unit.one}`;
}

function mergedText(ingredients: Ingredient[]): string {
  const { name } = ingredients[0];
  // One total for each unit, in the order they appear. "undefined" is "no unit", as in "4 ביצים".
  const totals = new Map<string | undefined, number>();
  for (const { amount, unit } of ingredients) {
    if (amount !== undefined) totals.set(unit, (totals.get(unit) ?? 0) + amount);
  }
  const amounts = [...totals].map(([unit, amount]) => formatAmount(amount, unit));
  if (amounts.length === 0) return name;
  if (ingredients.some(({ amount }) => amount === undefined)) amounts.push("ללא כמות");
  return amounts.length === 1 ? `${amounts[0]} ${name}` : `${name}: ${amounts.join(" + ")}`;
}

// Items with the same name become one row, in the place of the first of them. Bought items
// are kept apart from the others, so a row that is not bought shows only what is still needed.
export function mergeItems(items: ShoppingItem[]): ShoppingRow[] {
  const groups = new Map<string, { items: ShoppingItem[]; ingredients: Ingredient[] }>();
  for (const item of items) {
    const ingredient = parseIngredient(item.text);
    const name = plainQuotes(ingredient.name).toLowerCase().replace(/[.,;:]+$/, "");
    const key = `${item.bought} ${name}`;
    const group = groups.get(key) ?? { items: [], ingredients: [] };
    group.items.push(item);
    group.ingredients.push(ingredient);
    groups.set(key, group);
  }
  return [...groups.values()].map((group) => ({
    // A single item is shown exactly as it was written.
    text: group.items.length === 1 ? group.items[0].text : mergedText(group.ingredients),
    bought: group.items[0].bought,
    items: group.items,
  }));
}
