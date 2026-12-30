// Demo estimate engine and letter draft builder for Refund Radar.
//
// Everything here is a transparent, deterministic illustration. It does not read
// real seller policies, does not give a legal conclusion, and never sends or stores
// the visitor's personal details.

import { getSamplePolicy } from "./sample-policies.js";
import { rulesForCategory, rulesForRegion } from "./rules-reference.js";

const MAX_AMOUNT = 1000000;

/**
 * Parse a YYYY-MM-DD date to a Date at midnight UTC.
 *
 * :param value: Date string.
 * :return: The Date, or null when not a valid date.
 */
function parseDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Whole days between the purchase date and today (UTC).
 *
 * :param purchaseDate: YYYY-MM-DD.
 * :param today: YYYY-MM-DD for the comparison.
 * :return: Number of days, or null on bad input.
 */
function daysSince(purchaseDate, today) {
  const bought = parseDate(purchaseDate);
  const now = parseDate(today);
  if (!bought || !now) {
    return null;
  }
  const ms = now.getTime() - bought.getTime();
  return Math.floor(ms / 86400000);
}

/**
 * Round a demo amount to two decimals, without currency.
 *
 * :param value: Number.
 * :return: Rounded number.
 */
function round2(value) {
  return Math.round(value * 100) / 100;
}

/**
 * Validate estimate inputs.
 *
 * :param args: amount, purchaseDate, region, policyId.
 * :return: {ok: true, value} or {ok: false, reason, field}.
 */
export function validateEstimate(args) {
  const amount = Number(args.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    return { ok: false, reason: "Enter an amount greater than zero.", field: "amount" };
  }
  if (amount > MAX_AMOUNT) {
    return { ok: false, reason: "The amount is above the demo limit.", field: "amount" };
  }
  const purchased = parseDate(args.purchaseDate);
  if (!purchased) {
    return { ok: false, reason: "Enter the purchase date as YYYY-MM-DD.", field: "purchaseDate" };
  }
  const today = new Date().toISOString().slice(0, 10);
  if (daysSince(args.purchaseDate, today) < 0) {
    return { ok: false, reason: "The purchase date cannot be in the future.", field: "purchaseDate" };
  }
  if (args.policyId) {
    if (!getSamplePolicy(args.policyId)) {
      return { ok: false, reason: "Unknown sample policy id.", field: "policyId" };
    }
  }
  return { ok: true, value: { amount, purchased } };
}

/**
 * Produce a demo refund estimate from the sample terms and the dates entered.
 *
 * :param args: {amount, purchaseDate, region, policyId, arrivalDate?}.
 * :param today: YYYY-MM-DD override for tests.
 * :return: An estimate result, or {ok:false, reason, field} when refused.
 */
export function estimateRefund(args, today) {
  const check = validateEstimate(args);
  if (!check.ok) {
    return { ok: false, reason: check.reason, field: check.field };
  }
  const { amount } = check.value;
  const todayDate = today || new Date().toISOString().slice(0, 10);
  const policy = args.policyId ? getSamplePolicy(args.policyId) : null;
  const matchedRules = [
    ...rulesForCategory(policy ? policy.category : "any"),
    ...rulesForRegion(args.region),
  ];
  // De-duplicate rules by id.
  const seen = new Set();
  const rules = matchedRules.filter((rule) => {
    if (seen.has(rule.id)) {
      return false;
    }
    seen.add(rule.id);
    return true;
  });

  const basis = [];
  let status;
  let refundable = 0;
  let retained = 0;

  if (!policy) {
    status = "needs-detail";
    basis.push("Choose one of the sample policies (or paste your own terms) so the demo can map the clauses; this estimate alone applies no rule.");
  } else if (policy.refundModel.arrivalRelative) {
    status = "needs-detail";
    basis.push(`${policy.title}: the free-cancellation deadline runs from the arrival date, not the purchase date. Check the deadline on your booking confirmation; the demo cannot compute it without the arrival date.`);
  } else {
    const days = daysSince(args.purchaseDate, todayDate);
    const model = policy.refundModel;
    basis.push(`${policy.disclaimer}`);
    if (model.windowDays === 0) {
      status = "none";
      refundable = 0;
      basis.push("Under this sample policy, downloads, activated licenses and opened media are treated as non-refundable.");
    } else if (days <= model.windowDays) {
      const feePct = model.withinFeePct;
      retained = round2(amount * (feePct / 100));
      refundable = round2(amount - retained);
      status = feePct > 0 ? "partial" : "full";
      basis.push(`Within the sample ${model.windowDays}-day window (${days} day${days === 1 ? "" : "s"} since purchase).`);
      if (feePct > 0) {
        basis.push(`A ${feePct}% restocking/processing fee is retained under the sample terms.`);
      } else {
        basis.push("The sample terms allow the full amount back inside the window, subject to the stated conditions.");
      }
    } else {
      status = "none";
      refundable = 0;
      retained = round2(amount);
      basis.push(`Outside the sample ${model.windowDays}-day window (${days} day${days === 1 ? "" : "s"} since purchase); the sample terms show no refund for this case.`);
    }
  }

  const percentRefundable = amount > 0 ? round2((refundable / amount) * 100) : 0;
  return {
    ok: true,
    status,
    amount,
    refundable,
    retained: round2(amount - refundable),
    percentRefundable,
    amountNote: "Currency-neutral demo units; enter the amount shown on your own order confirmation.",
    basis,
    matchedRules: rules,
    policy: policy
      ? { id: policy.id, title: policy.title, disclaimer: policy.disclaimer }
      : null,
    caveat:
      "Sample mapping only, not legal advice. Real eligibility depends on your full terms, the seller and the applicable law; the official rule links above point to the source text.",
  };
}

/**
 * Validate the letter draft inputs.
 *
 * :param fields: claim form fields.
 * :return: {ok:true} or {ok:false, reason, field}.
 */
export function validateLetterFields(fields) {
  const required = [
    ["seller", "seller"],
    ["item", "item"],
    ["summary", "summary"],
  ];
  for (const [key, label] of required) {
    const value = String(fields[key] || "").trim();
    if (!value) {
      return { ok: false, reason: `Please fill in ${label} before drafting the letter.`, field: key };
    }
  }
  if (fields.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(fields.email).trim())) {
    return { ok: false, reason: "The email address does not look valid.", field: "email" };
  }
  return { ok: true };
}

/**
 * Build a plain-text维权信 draft from the form fields. No data is uploaded or stored.
 *
 * :param fields: {name, email, seller, orderRef, item, summary, desiredOutcome}.
 * :return: Plain text draft.
 */
export function buildLetter(fields) {
  const name = String(fields.name || "").trim() || "[Your name]";
  const email = String(fields.email || "").trim() || "[Your email]";
  const seller = String(fields.seller || "").trim();
  const orderRef = String(fields.orderRef || "").trim() || "[Order reference]";
  const item = String(fields.item || "").trim();
  const summary = String(fields.summary || "").trim();
  const desiredOutcome =
    String(fields.desiredOutcome || "").trim() || "a refund of the amount paid";
  const today = new Date().toISOString().slice(0, 10);

  const lines = [
    `Date: ${today}`,
    `To: ${seller}`,
    `From: ${name} (${email})`,
    `Order reference: ${orderRef}`,
    "",
    `Subject: Request regarding ${item} (order ${orderRef})`,
    "",
    `Hello,`,
    "",
    `I am writing about the following purchase:`,
    `- Item / service: ${item}`,
    `- Order reference: ${orderRef}`,
    "",
    `What happened:`,
    summary,
    "",
    `What I would like: ${desiredOutcome}.`,
    "",
    `Please confirm the next step and the deadline for a reply. I have kept the order confirmation, screenshots and any delivery messages for reference.`,
    "",
    `Regards,`,
    name,
    email,
    "",
    "---",
    "Draft generated locally by Refund Radar. This message is a starting point only; it is not legal advice. Check the seller's own terms and the applicable rules before sending.",
  ];
  return lines.join("\n");
}
