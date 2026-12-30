// Reference rules shown by Refund Radar. These are REAL, publicly checkable legal
// instruments or official consumer-protection pages, listed with their official
// source URL. They are mapped to demo topics for illustration only.
//
// The mapping below is NOT legal advice. Whether any rule applies to your purchase
// depends on the facts, the seller and the jurisdiction; the page says so plainly.
// Do not quote the summaries as a legal determination.

/**
 * Reference rules, each with an official source URL.
 *
 * appliesTo: demo categories the rule may be relevant to (from the sample library).
 * mappingNote: why the rule is shown next to that demo category.
 */
export const RULES_REFERENCE = [
  {
    id: "eu_directive_2011_83",
    jurisdiction: "European Union",
    topic: "14-day withdrawal right for distance and off-premises contracts",
    summary:
      "Consumers who buy at a distance (for example online or by mail order) or away from the seller's business premises generally have a 14-day withdrawal period to cancel, subject to the exceptions listed in the directive (such as sealed goods, perishable items and certain digital content).",
    officialUrl: "https://eur-lex.europa.eu/eli/dir/2011/83/oj",
    sourceLabel: "Directive 2011/83/EU (EUR-Lex, official journal)",
    appliesTo: ["e-commerce", "subscription", "digital-goods"],
    mappingNote: "Shown as a reference for online distance sales; the directive's own exceptions decide which items are covered.",
  },
  {
    id: "eu_reg_261_2004",
    jurisdiction: "European Union",
    topic: "Refund or re-routing when a flight is cancelled",
    summary:
      "Under Regulation (EC) No 261/2004, when a flight is cancelled the passenger may choose between reimbursement of the ticket or re-routing; the regulation also sets assistance and, in certain cases, compensation. This reference concerns air travel specifically.",
    officialUrl: "https://eur-lex.europa.eu/eli/reg/2004/261/oj",
    sourceLabel: "Regulation (EC) No 261/2004 (EUR-Lex, official journal)",
    appliesTo: ["air-travel"],
    mappingNote: "Shown for cancelled or significantly disrupted flights; it does not cover ordinary fare-rule cancellations.",
  },
  {
    id: "us_ftc_cooling_off",
    jurisdiction: "United States",
    topic: "Three-business-day cancellation for certain off-premises sales",
    summary:
      "The FTC Cooling-Off Rule (16 CFR Part 429) gives buyers three business days to cancel certain sales made at home, at work, in a dormitory or at a seller's temporary location. It does not cover every purchase, and listed exclusions apply.",
    officialUrl:
      "https://www.ecfr.gov/current/title-16/chapter-I/subchapter-D/part-429",
    sourceLabel: "16 CFR Part 429 — Cooling-off period (eCFR, official code)",
    appliesTo: ["e-commerce"],
    mappingNote: "Shown for sales concluded away from the seller's permanent place of business; ordinary online store terms are a separate matter.",
  },
  {
    id: "us_dot_24h",
    jurisdiction: "United States",
    topic: "24-hour reservation hold or refund for airline tickets",
    summary:
      "For airline tickets purchased at least seven days before departure, US carriers must either hold the reservation without payment for 24 hours or allow a penalty-free cancellation and refund within 24 hours of booking. The requirement applies to airline reservations, not to bookings through third-party travel agencies.",
    officialUrl:
      "https://www.transportation.gov/individuals/aviation-consumer-protection/refunds",
    sourceLabel: "US Department of Transportation — Airline refunds and cancellations",
    appliesTo: ["air-travel"],
    mappingNote: "Shown for the 24-hour window after booking; after that, the ticket's own fare rules apply.",
  },
];

/**
 * Look up a reference rule by id.
 *
 * :param id: Rule id.
 * :return: The rule, or null when unknown.
 */
export function getRule(id) {
  for (const rule of RULES_REFERENCE) {
    if (rule.id === id) {
      return rule;
    }
  }
  return null;
}

/**
 * Rules relevant to a demo category, plus a short note on the mapping.
 *
 * :param category: A sample-policy category, or "any".
 * :return: Matching rules with their mapping note.
 */
export function rulesForCategory(category) {
  if (!category || category === "any") {
    return RULES_REFERENCE.map((rule) => ({
      id: rule.id,
      jurisdiction: rule.jurisdiction,
      topic: rule.topic,
      summary: rule.summary,
      officialUrl: rule.officialUrl,
      sourceLabel: rule.sourceLabel,
      mappingNote: rule.mappingNote,
    }));
  }
  return RULES_REFERENCE.filter((rule) => rule.appliesTo.includes(category)).map(
    (rule) => ({
      id: rule.id,
      jurisdiction: rule.jurisdiction,
      topic: rule.topic,
      summary: rule.summary,
      officialUrl: rule.officialUrl,
      sourceLabel: rule.sourceLabel,
      mappingNote: rule.mappingNote,
    })
  );
}

/**
 * Rules relevant to a region label.
 *
 * :param region: One of "EU", "US", "any".
 * :return: Matching rules.
 */
export function rulesForRegion(region) {
  const regionKey = (region || "any").toLowerCase();
  const byRegion = {
    eu: ["eu_directive_2011_83", "eu_reg_261_2004"],
    us: ["us_ftc_cooling_off", "us_dot_24h"],
  };
  const ids = byRegion[regionKey];
  if (!ids) {
    return rulesForCategory("any");
  }
  return RULES_REFERENCE.filter((rule) => ids.includes(rule.id)).map((rule) => ({
    id: rule.id,
    jurisdiction: rule.jurisdiction,
    topic: rule.topic,
    summary: rule.summary,
    officialUrl: rule.officialUrl,
    sourceLabel: rule.sourceLabel,
    mappingNote: rule.mappingNote,
  }));
}
