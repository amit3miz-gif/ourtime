import { describe, expect, it } from "vitest";

import { mergeItems, parseIngredient } from "../src/ingredients.js";

describe("parseIngredient", () => {
  it.each([
    // text, amount, unit, name
    ["4 ביצים", 4, undefined, "ביצים"],
    ["200 גרם קמח", 200, "גרם", "קמח"],
    ["200גרם קמח", 200, "גרם", "קמח"],
    ["חצי כוס סוכר", 0.5, "כוס", "סוכר"],
    ["מלח", undefined, undefined, "מלח"],
    ["  2   כוסות  קמח לבן ", 2, "כוס", "קמח לבן"],
    ["1.5 ליטר חלב", 1.5, "ליטר", "חלב"],
    ["1,5 ליטר חלב", 1.5, "ליטר", "חלב"],
    ["1/2 כפית מלח", 0.5, "כפית", "מלח"],
    ["½ כפית מלח", 0.5, "כפית", "מלח"],
    ["1 1/2 כוסות מים", 1.5, "כוס", "מים"],
    ["1½ כוסות מים", 1.5, "כוס", "מים"],
    ["2 וחצי כוסות מים", 2.5, "כוס", "מים"],
    ["כוס וחצי מים", 1.5, "כוס", "מים"],
    ["2 כוסות ורבע מים", 2.25, "כוס", "מים"],
    ["שלושת רבעי כוס שמן", 0.75, "כוס", "שמן"],
    ["רבע כרוב", 0.25, undefined, "כרוב"],
    ["שתי כפות של סוכר", 2, "כף", "סוכר"],
    ["עשר עגבניות", 10, undefined, "עגבניות"],
    ["כוס סוכר", 1, "כוס", "סוכר"],
    ["חבילת פסטה", 1, "חבילה", "פסטה"],
    ["3 שיני שום", 3, "שן", "שום"],
    ['2 ק"ג תפוחי אדמה', 2, "קילו", "תפוחי אדמה"],
    ["2 ק״ג תפוחי אדמה", 2, "קילו", "תפוחי אדמה"],
    ["500 מ״ל שמנת", 500, "מ״ל", "שמנת"],
    ["100 ג׳ חמאה", 100, "גרם", "חמאה"],
    ["חלב 3%", undefined, undefined, "חלב 3%"],
    // A unit with nothing after it is the thing to buy.
    ["2 כוסות", 2, undefined, "כוסות"],
    ["שקית", undefined, undefined, "שקית"],
    // Words that only start like an amount or a unit.
    ["כוסברה", undefined, undefined, "כוסברה"],
    ["חצילים", undefined, undefined, "חצילים"],
    // Not understood, so all of it is the name.
    ["2-3 עגבניות", undefined, undefined, "2-3 עגבניות"],
    ["2 - 3 עגבניות", undefined, undefined, "2 - 3 עגבניות"],
    ["4", undefined, undefined, "4"],
    ["1/0 כוס מים", undefined, undefined, "1/0 כוס מים"],
  ])("parses '%s'", (text, amount, unit, name) => {
    expect(parseIngredient(text)).toEqual({ amount, unit, name });
  });
});

describe("mergeItems", () => {
  const items = (...texts: string[]) => texts.map((text, index) => ({ id: String(index), text, bought: false }));
  const merged = (...texts: string[]) => mergeItems(items(...texts)).map((row) => row.text);

  it.each([
    [["4 ביצים", "2 ביצים"], "6 ביצים"],
    [["200 גרם קמח", "300 גרם קמח"], "500 גרם קמח"],
    [["חצי כוס סוכר", "חצי כוס סוכר"], "1 כוס סוכר"],
    [["כוס סוכר", "חצי כוס סוכר"], "1½ כוסות סוכר"],
    [["שליש כוס שמן", "שליש כוס שמן", "שליש כוס שמן"], "1 כוס שמן"],
    [["0.1 ליטר מים", "0.2 ליטר מים"], "0.3 ליטר מים"],
    [["1 ק״ג בצל", '2 ק"ג בצל'], "3 קילו בצל"],
    [["200 גרם קמח", "1 כוס קמח"], "קמח: 200 גרם + 1 כוס"],
    [["200 גרם קמח", "כוס קמח", "100 גרם קמח", "2 כוסות קמח"], "קמח: 300 גרם + 3 כוסות"],
    [["2 בצל", "1 קילו בצל"], "בצל: 2 + 1 קילו"],
    [["מלח", "1 כפית מלח", "מלח"], "מלח: 1 כפית + ללא כמות"],
    [["מלח", "מלח"], "מלח"],
  ])("merges %j", (texts, expected) => {
    expect(merged(...texts)).toEqual([expected]);
  });

  it("keeps different names apart and shows single items as they were written", () => {
    const texts = ["חצי כוס סוכר", "קמח", "קמח לבן", "ביצה", "2 ביצים", "2-3 עגבניות"];
    expect(merged(...texts)).toEqual(texts);
  });

  it("puts a merged row in the place of its first item and keeps all its items", () => {
    const list = items("4 ביצים", "חלב", "2 ביצים");
    expect(mergeItems(list)).toEqual([
      { text: "6 ביצים", bought: false, items: [list[0], list[2]] },
      { text: "חלב", bought: false, items: [list[1]] },
    ]);
  });

  it("does not add what was already bought to what is still needed", () => {
    const [first, second, third] = items("4 ביצים", "2 ביצים", "1 ביצים");
    const rows = mergeItems([{ ...first, bought: true }, second, third]);
    expect(rows.map(({ text, bought }) => ({ text, bought }))).toEqual([
      { text: "4 ביצים", bought: true },
      { text: "3 ביצים", bought: false },
    ]);
  });

  it("returns no rows for an empty list", () => {
    expect(mergeItems([])).toEqual([]);
  });
});
