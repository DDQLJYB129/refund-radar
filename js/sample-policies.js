// Sample return/refund terms used by the Refund Radar demo.
//
// IMPORTANT: every policy below is self-written SAMPLE TEXT for demonstration only.
// It does not describe any real company, store, airline, hotel or service. Real
// terms always come from your own order confirmation or seller. See the disclaimer
// on the page: this site does not give legal advice.

/**
 * The demo policy library. Each policy is a self-written sample, flagged
 * "Sample terms (demo only)". Clauses are structured for the on-page reader.
 *
 * refundModel is only used by the demo estimate engine; it is not a legal rule.
 * - windowDays: cooling/return window measured from the purchase date, or null.
 * - withinFeePct: percentage the seller may keep as a restocking/processing fee
 *   when the window still applies (0 = full refund on the demo model).
 * - arrivalRelative: true when the deadline is relative to an arrival/booking
 *   date the demo form does not collect, so the engine must ask for details.
 */
export const SAMPLE_POLICIES = [
  {
    id: "demo_store_30day",
    title: "Sample online store — 30-day unused return",
    category: "e-commerce",
    scope: "Illustrative online retail purchase",
    disclaimer: "Sample terms (demo only). Not any real retailer's policy.",
    refundModel: {
      windowDays: 30,
      withinFeePct: 0,
      arrivalRelative: false,
      outsideRefund: "none",
      note: "Opened electronics may carry a restocking fee under the sample terms; the demo model shows a full refund only for unused items.",
    },
    clauses: [
      {
        id: "store-1",
        label: "Return window",
        text: "Unused items in original condition may be returned within 30 days of delivery for a refund.",
      },
      {
        id: "store-2",
        label: "Condition",
        text: "Items must be unused, unworn and in their original packaging with all labels and accessories attached.",
      },
      {
        id: "store-3",
        label: "Restocking on opened electronics",
        text: "Opened or unsealed electronics may be subject to a restocking fee shown at checkout; the fee is stated on the order confirmation.",
      },
      {
        id: "store-4",
        label: "Refund method",
        text: "Approved refunds are returned to the original payment method; original shipping charges are not refunded unless the item arrived defective.",
      },
      {
        id: "store-5",
        label: "Sale and clearance items",
        text: "Items marked final sale, clearance or personalized cannot be returned or exchanged.",
      },
      {
        id: "store-6",
        label: "How to request a return",
        text: "Start a return from the order page, keep the tracking number, and send the item back within the window stated on the confirmation.",
      },
    ],
  },
  {
    id: "demo_airline_24h",
    title: "Sample airline — 24-hour free cancellation",
    category: "air-travel",
    scope: "Illustrative airline reservation",
    disclaimer: "Sample terms (demo only). Not any real airline's fare rules.",
    refundModel: {
      windowDays: 1,
      withinFeePct: 0,
      arrivalRelative: false,
      outsideRefund: "fare-specific",
      note: "After the 24-hour window, the fare rules attached to the ticket decide; no-show may forfeit the base fare.",
    },
    clauses: [
      {
        id: "air-1",
        label: "24-hour hold or cancel",
        text: "A reservation made at least seven days before departure may be held or cancelled without penalty within 24 hours of booking.",
      },
      {
        id: "air-2",
        label: "After 24 hours",
        text: "Cancellations after the 24-hour window follow the fare rules printed on the ticket; some fares are non-refundable.",
      },
      {
        id: "air-3",
        label: "No-show",
        text: "If the passenger does not board and does not cancel beforehand, the base fare may be forfeited; taxes and fees are handled per the fare rules.",
      },
      {
        id: "air-4",
        label: "Changes vs refunds",
        text: "A change fee and any fare difference may apply; it can sometimes be cheaper to request a refund and rebook, subject to the fare rules.",
      },
      {
        id: "air-5",
        label: "Third-party bookings",
        text: "Reservations made through a travel agency or online agency follow that seller's own cancellation and refund conditions.",
      },
    ],
  },
  {
    id: "demo_hotel_freecancel",
    title: "Sample hotel — free cancellation before deadline",
    category: "hospitality",
    scope: "Illustrative hotel booking",
    disclaimer: "Sample terms (demo only). Not any real hotel's cancellation policy.",
    refundModel: {
      windowDays: null,
      withinFeePct: 0,
      arrivalRelative: true,
      outsideRefund: "first-night",
      note: "The free-cancellation deadline runs from the arrival date, not the purchase date; the demo needs the arrival date to estimate.",
    },
    clauses: [
      {
        id: "hotel-1",
        label: "Free-cancellation deadline",
        text: "A booking may be cancelled free of charge up to three days before the scheduled arrival date.",
      },
      {
        id: "hotel-2",
        label: "Late cancellation",
        text: "Cancellations after the deadline are charged the first night's rate; the remaining nights are released.",
      },
      {
        id: "hotel-3",
        label: "No-show",
        text: "A no-show without prior cancellation is charged the first night's rate; the reservation is released for other guests.",
      },
      {
        id: "hotel-4",
        label: "Prepay non-refundable rate",
        text: "A non-refundable prepay rate is excluded from the free-cancellation window and is charged in full at booking.",
      },
      {
        id: "hotel-5",
        label: "Deposit",
        text: "Any deposit held at booking is refunded according to the rate chosen at the time of reservation.",
      },
    ],
  },
  {
    id: "demo_subscription_autorenew",
    title: "Sample subscription — auto-renewing monthly plan",
    category: "subscription",
    scope: "Illustrative recurring subscription",
    disclaimer: "Sample terms (demo only). Not any real service's subscription terms.",
    refundModel: {
      windowDays: 7,
      withinFeePct: 0,
      arrivalRelative: false,
      outsideRefund: "none",
      note: "Once a renewal cycle has begun, the sample terms allow no refund for the current cycle; pausing is not cancellation.",
    },
    clauses: [
      {
        id: "sub-1",
        label: "Auto-renewal",
        text: "The plan renews automatically each billing cycle until the subscriber cancels before the renewal date.",
      },
      {
        id: "sub-2",
        label: "Cancellation timing",
        text: "Cancel in the account area before the next renewal date; access continues until the end of the paid cycle.",
      },
      {
        id: "sub-3",
        label: "Cooling-off after first purchase",
        text: "The first purchase may be cancelled for a refund within seven days of signing up, where stated on the confirmation.",
      },
      {
        id: "sub-4",
        label: "After renewal",
        text: "Once a renewal cycle has started, the sample terms do not refund the current cycle; the next cycle can still be cancelled.",
      },
      {
        id: "sub-5",
        label: "Pause vs cancel",
        text: "Pausing or suspending the plan is not a cancellation; recurring charges continue according to the plan settings.",
      },
      {
        id: "sub-6",
        label: "Promotional pricing",
        text: "Introductory pricing applies for its stated period and then switches to the standard rate shown on the renewal notice.",
      },
    ],
  },
  {
    id: "demo_digital_sealed",
    title: "Sample digital goods — sealed media only",
    category: "digital-goods",
    scope: "Illustrative software, download or sealed media",
    disclaimer: "Sample terms (demo only). Not any real seller's digital terms.",
    refundModel: {
      windowDays: 0,
      withinFeePct: 100,
      arrivalRelative: false,
      outsideRefund: "none",
      note: "Downloads, activated licenses and opened media are treated as non-refundable under the sample terms; defects are replaced.",
    },
    clauses: [
      {
        id: "dig-1",
        label: "Sealed physical media",
        text: "Physical software or media may be returned only if the seal is intact; opened or used copies cannot be returned.",
      },
      {
        id: "dig-2",
        label: "Downloads and keys",
        text: "Downloaded software, activation keys and account-linked licenses are non-refundable once delivered or activated.",
      },
      {
        id: "dig-3",
        label: "Defects",
        text: "A defective product is replaced or repaired rather than refunded, where the seller can verify the fault.",
      },
      {
        id: "dig-4",
        label: "Transferability",
        text: "Licenses are tied to the account or device stated at purchase and cannot be transferred after delivery.",
      },
      {
        id: "dig-5",
        label: "Compatibility",
        text: "Check the listed system requirements before purchase; an incompatible device chosen by the buyer is not a defect.",
      },
    ],
  },
];

/**
 * Look up one sample policy by id.
 *
 * :param id: Policy id from the library.
 * :return: The policy, or null when no sample policy matches.
 */
export function getSamplePolicy(id) {
  for (const policy of SAMPLE_POLICIES) {
    if (policy.id === id) {
      return policy;
    }
  }
  return null;
}

/**
 * Public catalog summary, without the full clause text.
 *
 * :return: Array of {id, title, category, scope, disclaimer}.
 */
export function samplePolicyCatalog() {
  return SAMPLE_POLICIES.map((policy) => ({
    id: policy.id,
    title: policy.title,
    category: policy.category,
    scope: policy.scope,
    disclaimer: policy.disclaimer,
  }));
}
