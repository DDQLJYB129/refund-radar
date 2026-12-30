// Registers this website's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
//
// Each action wraps a method of the running page (App.page). The business rules stay
// in js/app.js, js/sample-policies.js, js/rules-reference.js and js/refund-engine.js.
// Operations return {ok: false, reason, field} when they refuse input, before changing
// anything. A throw is reported as "unknown".
// js/app.js is imported by the same URL that index.html uses, so there is one page state.
import { App } from "./js/app.js";
import { samplePolicyCatalog } from "./js/sample-policies.js";

const POLICY_IDS = samplePolicyCatalog().map((policy) => policy.id);
const CATEGORIES = ["e-commerce", "air-travel", "hospitality", "subscription", "digital-goods"];
const REGIONS = ["any", "EU", "US"];

/**
 * Describes Refund Radar's operations as actions the agents can call.
 */
class SiteActions {
  /**
   * Register every site action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(SiteActions.listPoliciesAction());
    actions.register(SiteActions.readPolicyAction());
    actions.register(SiteActions.lookupRulesAction());
    actions.register(SiteActions.estimateRefundAction());
    actions.register(SiteActions.getClaimAction());
    actions.register(SiteActions.fillClaimFormAction());
    actions.register(SiteActions.draftLetterAction());
  }

  /**
   * Read the sample-policy catalog: titles, categories and demo disclaimers.
   *
   * :return: The action definition.
   */
  static listPoliciesAction() {
    return {
      name: "list_sample_policies",
      description:
        "Read the self-written sample policy library: each sample policy's id, title, category, scope and demo disclaimer. Call it before asking about a sample clause, and again in each turn that needs it: the visitor can also use the page. These are demo terms, not real company policies.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.listPolicies,
    };
  }

  /**
   * Return the catalog.
   *
   * :return: Policy summaries.
   */
  static listPolicies() {
    return App.page.listPolicies();
  }

  /**
   * Read one sample policy's full clauses.
   *
   * :return: The action definition.
   */
  static readPolicyAction() {
    return {
      name: "read_policy",
      description:
        "Read one sample policy's structured clauses by its id from website_list_sample_policies. Returns the clause labels and text, or ok false with a reason when the id is unknown. This is demo text, not a real company's policy.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["policyId"],
        properties: {
          policyId: {
            type: "string",
            enum: POLICY_IDS,
            description: "Sample policy id from website_list_sample_policies.",
          },
        },
      },
      execute: SiteActions.readPolicy,
    };
  }

  /**
   * Read one sample policy.
   *
   * :param args: Validated arguments with policyId.
   * :return: The policy, or {ok:false, reason}.
   */
  static readPolicy(args) {
    return App.page.readPolicy(args.policyId);
  }

  /**
   * Look up public reference rules by category and/or region.
   *
   * :return: The action definition.
   */
  static lookupRulesAction() {
    return {
      name: "lookup_rules",
      description:
        "Look up the public reference rules that may map to a purchase category or region, each with its official source URL and a note that the mapping is not legal advice. Call it to explain which real instrument is relevant; it does not decide eligibility.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          category: {
            type: "string",
            enum: CATEGORIES,
            description: "Sample-policy category to match, or leave out for all.",
          },
          region: {
            type: "string",
            enum: REGIONS,
            description: "Reference region to match: any, EU or US.",
          },
        },
      },
      execute: SiteActions.lookupRules,
    };
  }

  /**
   * Look up rules through the page's own reader.
   *
   * :param args: Validated arguments.
   * :return: Matching rules.
   */
  static lookupRules(args) {
    return App.page.lookupRules(args || {});
  }

  /**
   * Run the demo refund estimate.
   *
   * :return: The action definition.
   */
  static estimateRefundAction() {
    return {
      name: "estimate_refund",
      description:
        "Run the transparent demo estimate over the sample terms: refundable amount, retained amount, basis and matched reference rules with source links. It only updates this page session's last estimate; nothing is written to disk, saved to a server or uploaded. Returns ok false with the site's reason when the amount or date is invalid, changing nothing. This is an illustration, not a legal conclusion.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["amount", "purchaseDate"],
        properties: {
          amount: {
            type: "number",
            minimum: 0.01,
            maximum: 1000000,
            description: "Amount paid, in currency-neutral demo units, from the visitor's own confirmation.",
          },
          purchaseDate: {
            type: "string",
            format: "date",
            description: "Purchase date, YYYY-MM-DD.",
          },
          region: {
            type: "string",
            enum: REGIONS,
            description: "Reference region: any, EU or US.",
          },
          policyId: {
            type: "string",
            enum: POLICY_IDS,
            description: "Sample policy id from website_list_sample_policies, optional.",
          },
        },
      },
      execute: SiteActions.estimateRefund,
    };
  }

  /**
   * Estimate through the page's own engine.
   *
   * :param args: Validated arguments.
   * :return: The estimate, or {ok:false, reason}.
   */
  static estimateRefund(args) {
    return App.page.estimate(args);
  }

  /**
   * Read the current claim form and latest letter draft in this session.
   *
   * :return: The action definition.
   */
  static getClaimAction() {
    return {
      name: "get_claim",
      description:
        "Read the claim form currently on the page, the latest generated letter draft, the latest claim summary and the current version. Call it before drafting a letter so the check uses the fresh version.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.getClaim,
    };
  }

  /**
   * Return the current claim state.
   *
   * :return: Claim state.
   */
  static getClaim() {
    return App.page.getClaim();
  }

  /**
   * Fill the claim draft form on the page (undoable by the visitor).
   *
   * :return: The action definition.
   */
  static fillClaimFormAction() {
    return {
      name: "fill_claim_form",
      description:
        "Call it only when the visitor asks to fill the claim draft form. Put the claim details into the form on the page, so the visitor can review and finish it there. It does not draft or send a letter. Replaces the fields already filled; returns the updated form and version, or ok false with the site's reason, changing nothing.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          name: { type: "string", maxLength: 120, description: "The visitor's name. Optional." },
          email: { type: "string", maxLength: 120, description: "The visitor's email. Optional." },
          seller: { type: "string", maxLength: 120, description: "Seller or company the claim is addressed to." },
          orderRef: { type: "string", maxLength: 60, description: "Order reference from the confirmation. Optional." },
          item: { type: "string", maxLength: 120, description: "Item or service in question." },
          summary: { type: "string", maxLength: 2000, description: "What happened, with dates and records." },
          desiredOutcome: { type: "string", maxLength: 120, description: "Desired outcome, such as a refund. Optional." },
        },
      },
      execute: SiteActions.fillClaimForm,
    };
  }

  /**
   * Fill the form through the page's own draft function.
   *
   * :param args: Validated fields.
   * :return: The updated claim state, or {ok:false, reason}.
   */
  static fillClaimForm(args) {
    return App.page.fillClaimForm(args || {});
  }

  /**
   * Generate the local letter draft, which the visitor must confirm.
   *
   * :return: The action definition.
   */
  static draftLetterAction() {
    return {
      name: "draft_letter",
      description:
        "Generate the consumer letter draft from the claim form on the page. First ask for the seller, item and summary; name, email, order reference and desired outcome are optional. In the turn you call it, first call website_get_claim and wait for its result: this needs its current version, and results from earlier turns are not kept. The browser asks the visitor to confirm. Nothing is sent or uploaded; the draft stays in the page session. The site refuses a stale expectedVersion or missing required fields. Returns the draft text and claim summary.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["seller", "item", "summary", "expectedVersion"],
        properties: {
          name: { type: "string", maxLength: 120, description: "The visitor's name. Optional." },
          email: { type: "string", maxLength: 120, description: "The visitor's email. Optional." },
          seller: { type: "string", maxLength: 120, description: "Seller or company the letter is addressed to." },
          orderRef: { type: "string", maxLength: 60, description: "Order reference. Optional." },
          item: { type: "string", maxLength: 120, description: "Item or service in question." },
          summary: { type: "string", maxLength: 2000, description: "What happened, with dates and records." },
          desiredOutcome: { type: "string", maxLength: 120, description: "Desired outcome. Optional." },
          expectedVersion: {
            type: "integer",
            minimum: 1,
            description: "The latest version from website_get_claim in this turn.",
          },
        },
      },
      execute: SiteActions.draftLetter,
    };
  }

  /**
   * Draft through the same function the page's own button uses.
   *
   * :param args: Validated, visitor-confirmed arguments.
   * :return: The draft receipt, or {ok:false, reason}.
   * :raises Error: Only on an unexpected failure; the runtime then reports "unknown".
   */
  static draftLetter(args) {
    return App.page.draftLetter(args || {});
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
