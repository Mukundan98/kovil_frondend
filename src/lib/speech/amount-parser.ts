export interface ParsedAmountResult {
  parsedAmount: string | null;
  confidence: "high" | "ambiguous";
  rawText: string;
  reason?: string;
}

const ENGLISH_NUMBERS: Record<string, number> = {
  zero: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
};

const ENGLISH_MULTIPLIERS: Record<string, number> = {
  hundred: 100,
  thousand: 1000,
  lakh: 100000,
  lakhs: 100000,
  million: 1000000,
};

const TAMIL_BASE_NUMBERS: Record<string, number> = {
  "பூஜ்ஜியம்": 0,
  "ஒன்று": 1,
  "ஒரு": 1,
  "இரண்டு": 2,
  "இரு": 2,
  "மூன்று": 3,
  "நான்கு": 4,
  "ஐந்து": 5,
  "ஆறு": 6,
  "ஏழு": 7,
  "எட்டு": 8,
  "ஒன்பது": 9,
  "பத்து": 10,
  "இருபது": 20,
  "முப்பது": 30,
  "நாற்பது": 40,
  "ஐம்பது": 50,
  "அறுபது": 60,
  "எழுபது": 70,
  "எண்பது": 80,
  "தொண்ணூறு": 90,
  "நூறு": 100,
  "இருநூறு": 200,
  "முந்நூறு": 300,
  "நானூறு": 400,
  "ஐந்நூறு": 500,
  "அறுநூறு": 600,
  "எழுநூறு": 700,
  "எண்ணூறு": 800,
  "தொள்ளாயிரம்": 900,
  "ஆயிரம்": 1000,
  "லட்சம்": 100000,
  "இலட்சம்": 100000,
};

const TAMIL_COMPOUND_PREFIXES: Array<[string, number]> = [
  ["ஆயிரத்து", 1000],
  ["நூற்று", 100],
  ["இருநூற்று", 200],
  ["முந்நூற்று", 300],
  ["நானூற்று", 400],
  ["ஐந்நூற்று", 500],
  ["அறுநூற்று", 600],
  ["எழுநூற்று", 700],
  ["எண்ணூற்று", 800],
  ["தொள்ளாயிரத்து", 900],
  ["இருபத்து", 20],
  ["முப்பத்து", 30],
  ["நாற்பத்து", 40],
  ["ஐம்பத்து", 50],
  ["அறுபத்து", 60],
  ["எழுபத்து", 70],
  ["எண்பத்து", 80],
  ["தொண்ணூற்று", 90],
  ["பதினொன்று", 11],
  ["பன்னிரண்டு", 12],
  ["பதிமூன்று", 13],
  ["பதினான்கு", 14],
  ["பதினைந்து", 15],
  ["பதினாறு", 16],
  ["பதினேழு", 17],
  ["பதினெட்டு", 18],
  ["பத்தொன்பது", 19],
];

const IGNORE_CURRENCY_WORDS = new Set([
  "rupees",
  "rupee",
  "rs",
  "lkr",
  "only",
  "and",
  "ரூபாய்",
  "ரூபா",
  "ரூ",
  "மட்டும்",
]);

function parseEnglishWords(tokens: string[]): number | null {
  let total = 0;
  let current = 0;
  let matchedAny = false;

  for (const token of tokens) {
    if (IGNORE_CURRENCY_WORDS.has(token)) continue;
    if (token in ENGLISH_NUMBERS) {
      current += ENGLISH_NUMBERS[token];
      matchedAny = true;
    } else if (token === "hundred") {
      current = (current === 0 ? 1 : current) * 100;
      matchedAny = true;
    } else if (token in ENGLISH_MULTIPLIERS) {
      const mult = ENGLISH_MULTIPLIERS[token];
      total += (current === 0 ? 1 : current) * mult;
      current = 0;
      matchedAny = true;
    } else if (/^\d+(\.\d{1,2})?$/.test(token)) {
      const n = Number(token);
      if (!Number.isFinite(n)) return null;
      current += n;
      matchedAny = true;
    } else {
      return null;
    }
  }

  return matchedAny ? total + current : null;
}

function parseTamilWords(tokens: string[]): number | null {
  let total = 0;
  let current = 0;
  let matchedAny = false;

  for (const raw of tokens) {
    if (IGNORE_CURRENCY_WORDS.has(raw)) continue;

    if (/^\d+(\.\d{1,2})?$/.test(raw)) {
      current += Number(raw);
      matchedAny = true;
      continue;
    }

    if (raw in TAMIL_BASE_NUMBERS) {
      const val = TAMIL_BASE_NUMBERS[raw];
      if (val === 1000 || val === 100000) {
        total += (current === 0 ? 1 : current) * val;
        current = 0;
      } else {
        current += val;
      }
      matchedAny = true;
      continue;
    }

    const prefixMatch = TAMIL_COMPOUND_PREFIXES.find(([prefix]) => raw === prefix);
    if (prefixMatch) {
      const [, val] = prefixMatch;
      if (val === 1000) {
        total += (current === 0 ? 1 : current) * 1000;
        current = 0;
      } else {
        current += val;
      }
      matchedAny = true;
      continue;
    }

    // Unknown token -> ambiguous
    return null;
  }

  return matchedAny ? total + current : null;
}

/**
 * Conservatively parses spoken English or Tamil amount text.
 * Never guesses when the phrase contains multiple unrelated numbers or unrecognised words.
 */
export function parseSpokenAmount(rawText: string): ParsedAmountResult {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return {
      parsedAmount: null,
      confidence: "ambiguous",
      rawText,
      reason: "No speech text was detected.",
    };
  }

  // Strip commas and common currency prefixes like "LKR 1,500.00" or "Rs. 500"
  const normalized = trimmed
    .replace(/,/g, "")
    .replace(/\b(?:rs\.?|lkr)\s*/gi, "")
    .trim();

  // Direct numeric match (e.g. "1500", "1500.50")
  if (/^\d+(?:\.\d{1,2})?$/.test(normalized)) {
    const num = Number(normalized);
    if (Number.isFinite(num) && num > 0) {
      return {
        parsedAmount: num.toFixed(2),
        confidence: "high",
        rawText,
      };
    }
  }

  // Check if there are multiple separate numeric groups (e.g., "100 or 200")
  const numericMatches = normalized.match(/\d+(?:\.\d+)?/g);
  if (numericMatches && numericMatches.length > 1) {
    return {
      parsedAmount: null,
      confidence: "ambiguous",
      rawText,
      reason: "Multiple numbers were heard. Please type the exact amount manually.",
    };
  }

  const tokens = normalized
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}.\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);

  if (tokens.length === 0) {
    return {
      parsedAmount: null,
      confidence: "ambiguous",
      rawText,
      reason: "Could not identify a clear numeric amount.",
    };
  }

  // Handle single numeric token paired with currency words ("500 rupees", "1500 ரூபாய்")
  const filteredNonCurrency = tokens.filter((t) => !IGNORE_CURRENCY_WORDS.has(t));
  if (filteredNonCurrency.length === 1 && /^\d+(?:\.\d{1,2})?$/.test(filteredNonCurrency[0])) {
    const num = Number(filteredNonCurrency[0]);
    if (Number.isFinite(num) && num > 0) {
      return {
        parsedAmount: num.toFixed(2),
        confidence: "high",
        rawText,
      };
    }
  }

  const englishParsed = parseEnglishWords(tokens);
  if (englishParsed !== null && Number.isFinite(englishParsed) && englishParsed > 0) {
    return {
      parsedAmount: englishParsed.toFixed(2),
      confidence: "high",
      rawText,
    };
  }

  const tamilParsed = parseTamilWords(tokens);
  if (tamilParsed !== null && Number.isFinite(tamilParsed) && tamilParsed > 0) {
    return {
      parsedAmount: tamilParsed.toFixed(2),
      confidence: "high",
      rawText,
    };
  }

  return {
    parsedAmount: null,
    confidence: "ambiguous",
    rawText,
    reason:
      "The spoken amount was ambiguous. Please review the recognised text and enter the numeric amount manually.",
  };
}
