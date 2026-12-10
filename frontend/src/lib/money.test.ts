import { describe, expect, it } from "vitest";
import { formatMoney, groupIndian, parseAmount, toBengaliDigits } from "./money";

describe("formatMoney", () => {
  it("formats with South Asian grouping and Bengali digits", () => {
    expect(formatMoney(0)).toBe("৳ ০");
    expect(formatMoney(1250000)).toBe("৳ ১২,৫০০");
    expect(formatMoney(10000000)).toBe("৳ ১,০০,০০০");
    expect(formatMoney(8450000)).toBe("৳ ৮৪,৫০০");
  });

  it("handles negatives and paisa", () => {
    expect(formatMoney(-200000)).toBe("−৳ ২,০০০");
    expect(formatMoney(123456789)).toBe("৳ ১২,৩৪,৫৬৭.৮৯");
  });

  it("supports latin digits and signs", () => {
    expect(
      formatMoney(123456750, { bengali: false, showSign: true }),
    ).toBe("+৳ 12,34,567.50");
  });
});

describe("parseAmount", () => {
  it("accepts Bengali and latin digits", () => {
    expect(parseAmount("১,২৫০.৫০")).toBe(125050);
    expect(parseAmount("৳ 1250")).toBe(125000);
    expect(parseAmount("450")).toBe(45000);
  });

  it("rejects invalid input", () => {
    expect(parseAmount("")).toBeNaN();
    expect(parseAmount("abc")).toBeNaN();
    expect(parseAmount("1.234")).toBeNaN();
  });
});

describe("groupIndian", () => {
  it("groups lakh and crore style", () => {
    expect(groupIndian("1234567")).toBe("12,34,567");
    expect(groupIndian("123456789")).toBe("12,34,56,789");
  });
});

describe("toBengaliDigits", () => {
  it("converts digits only", () => {
    expect(toBengaliDigits("12/34")).toBe("১২/৩৪");
  });
});
