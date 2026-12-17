import { describe, expect, it } from "vitest";
import { parseSpokenAmount } from "../speech/amount-parser";

describe("conservative spoken amount parser", () => {
  it("parses direct numbers and currency-prefixed phrases", () => {
    expect(parseSpokenAmount("1500")).toMatchObject({
      parsedAmount: "1500.00",
      confidence: "high",
    });
    expect(parseSpokenAmount("LKR 2,500.50")).toMatchObject({
      parsedAmount: "2500.50",
      confidence: "high",
    });
    expect(parseSpokenAmount("500 rupees")).toMatchObject({
      parsedAmount: "500.00",
      confidence: "high",
    });
  });

  it("parses spoken English number words", () => {
    expect(parseSpokenAmount("two thousand five hundred rupees")).toMatchObject({
      parsedAmount: "2500.00",
      confidence: "high",
    });
  });

  it("parses spoken Tamil number words", () => {
    expect(parseSpokenAmount("ஐந்நூறு ரூபாய்")).toMatchObject({
      parsedAmount: "500.00",
      confidence: "high",
    });
    expect(parseSpokenAmount("இரண்டு ஆயிரம்")).toMatchObject({
      parsedAmount: "2000.00",
      confidence: "high",
    });
  });

  it("rejects ambiguous spoken phrases instead of guessing", () => {
    expect(parseSpokenAmount("five hundred or one thousand")).toMatchObject({
      parsedAmount: null,
      confidence: "ambiguous",
    });
    expect(parseSpokenAmount("100 200")).toMatchObject({
      parsedAmount: null,
      confidence: "ambiguous",
    });
    expect(parseSpokenAmount("donation for abishegam")).toMatchObject({
      parsedAmount: null,
      confidence: "ambiguous",
    });
  });
});
