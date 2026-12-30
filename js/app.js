// Refund Radar page. index.html loads this module.
//
// App.page is the running page. The assistant's actions (site-actions.js) and the
// confirmation dialog (site.js) call the same methods the page's own buttons use,
// so there is one set of rules. All data stays in this page session: nothing is
// uploaded, written to a server, or persisted to disk.

import { samplePolicyCatalog, getSamplePolicy } from "./sample-policies.js";
import { RULES_REFERENCE, rulesForCategory, rulesForRegion } from "./rules-reference.js";
import { estimateRefund, validateLetterFields, buildLetter } from "./refund-engine.js";

const CLAIM_FIELDS = [
  "name",
  "email",
  "seller",
  "orderRef",
  "item",
  "summary",
  "desiredOutcome",
];

/**
 * The running Refund Radar page.
 */
class RefundRadarPage {
  /**
   * :param doc: The page document.
   */
  constructor(doc) {
    this.doc = doc;
    this.state = {
      version: 1,
      selectedPolicyId: "",
      pastedTerms: "",
      lastEstimate: null,
      claimForm: {
        name: "",
        email: "",
        seller: "",
        orderRef: "",
        item: "",
        summary: "",
        desiredOutcome: "",
      },
      letterDraft: null,
      latestClaim: null,
    };
  }

  /**
   * Bind the page's own buttons and render the static catalog.
   */
  start() {
    this.bindUi();
    this.renderPolicyOptions();
  }

  // ---- State -------------------------------------------------------------

  /**
   * Fresh copy of the page state, for the read action.
   *
   * :return: Plain JSON state.
   */
  readState() {
    return {
      version: this.state.version,
      today: new Date().toISOString().slice(0, 10),
      samplePolicies: samplePolicyCatalog(),
      rules: RULES_REFERENCE.map((rule) => ({
        id: rule.id,
        jurisdiction: rule.jurisdiction,
        topic: rule.topic,
        officialUrl: rule.officialUrl,
        sourceLabel: rule.sourceLabel,
        appliesTo: rule.appliesTo,
      })),
      selectedPolicyId: this.state.selectedPolicyId,
      pastedTerms: this.state.pastedTerms,
      lastEstimate: this.state.lastEstimate,
      claimForm: { ...this.state.claimForm },
      letterDraft: this.state.letterDraft,
      latestClaim: this.state.latestClaim,
    };
  }

  // ---- Reads used by the agent actions -----------------------------------

  /**
   * Catalog of the self-written sample policies.
   *
   * :return: Array of policy summaries.
   */
  listPolicies() {
    return samplePolicyCatalog();
  }

  /**
   * One sample policy's full clauses.
   *
   * :param policyId: Policy id.
   * :return: The policy, or {ok:false, reason} when unknown.
   */
  readPolicy(policyId) {
    const policy = getSamplePolicy(policyId);
    if (!policy) {
      return { ok: false, reason: "Unknown sample policy id.", field: "policyId" };
    }
    return {
      ok: true,
      id: policy.id,
      title: policy.title,
      category: policy.category,
      scope: policy.scope,
      disclaimer: policy.disclaimer,
      clauses: policy.clauses,
    };
  }

  /**
   * Reference rules relevant to a category and/or region.
   *
   * :param args: {category?, region?}.
   * :return: Matching rules with official source links.
   */
  lookupRules(args = {}) {
    const category = args.category || "any";
    const region = args.region || "any";
    const byCategory = rulesForCategory(category);
    const byRegion = rulesForRegion(region);
    const seen = new Set();
    const merged = [];
    for (const rule of [...byCategory, ...byRegion]) {
      if (seen.has(rule.id)) {
        continue;
      }
      seen.add(rule.id);
      merged.push(rule);
    }
    return { ok: true, rules: merged };
  }

  /**
   * Run the demo estimate engine and keep the result on the page.
   *
   * :param args: {amount, purchaseDate, region, policyId}.
   * :return: The estimate, or {ok:false, reason}.
   */
  estimate(args) {
    const result = estimateRefund(args);
    if (result.ok) {
      this.state.lastEstimate = result;
    }
    return result;
  }

  /**
   * Current claim form and latest letter draft in this page session.
   *
   * :return: {version, claimForm, letterDraft, latestClaim}.
   */
  getClaim() {
    return {
      version: this.state.version,
      claimForm: { ...this.state.claimForm },
      letterDraft: this.state.letterDraft,
      latestClaim: this.state.latestClaim,
    };
  }

  // ---- Writes -------------------------------------------------------------

  /**
   * Fill the claim draft form on the page (undoable: the visitor can clear it).
   *
   * :param args: Claim form fields.
   * :return: The updated claim state, or {ok:false, reason}.
   */
  fillClaimForm(args) {
    const fields = this.normalizeFields(args);
    if (fields.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) {
      return { ok: false, reason: "The email address does not look valid.", field: "email" };
    }
    this.state.claimForm = { ...this.state.claimForm, ...fields };
    this.state.version += 1;
    return this.getClaim();
  }

  /**
   * Read-only check for the letter-draft action: fields present and version fresh.
   *
   * :param args: Claim fields plus expectedVersion.
   * :return: {ok:true, details} or {ok:false, reason, field}.
   */
  checkLetterReady(args) {
    const fields = this.normalizeFields(args);
    const fieldCheck = validateLetterFields(fields);
    if (!fieldCheck.ok) {
      return { ok: false, reason: fieldCheck.reason, field: fieldCheck.field };
    }
    const expectedVersion = Number(args.expectedVersion);
    if (!Number.isFinite(expectedVersion) || expectedVersion !== this.state.version) {
      return {
        ok: false,
        reason: "The claim form changed since this check was made; re-read the claim and try again.",
        field: "expectedVersion",
      };
    }
    return {
      ok: true,
      details: {
        seller: fields.seller,
        item: fields.item,
        orderRef: fields.orderRef || "[Order reference]",
        desiredOutcome: fields.desiredOutcome || "a refund of the amount paid",
      },
    };
  }

  /**
   * Generate the letter draft in this page session. This does not send or upload
   * anything; the visitor copies or downloads the draft themselves.
   *
   * :param args: Claim fields plus expectedVersion.
   * :return: Receipt with the draft, or {ok:false, reason}.
   */
  draftLetter(args) {
    const check = this.checkLetterReady(args);
    if (!check.ok) {
      return { ok: false, reason: check.reason, field: check.field };
    }
    const fields = this.normalizeFields(args);
    this.state.claimForm = { ...this.state.claimForm, ...fields };
    const letterDraft = buildLetter(fields);
    this.state.letterDraft = letterDraft;
    this.state.latestClaim = {
      seller: fields.seller,
      item: fields.item,
      orderRef: fields.orderRef || "",
      draftedAt: new Date().toISOString().slice(0, 10),
    };
    this.state.version += 1;
    return {
      ok: true,
      letterDraft,
      version: this.state.version,
      claim: this.state.latestClaim,
    };
  }

  /**
   * Trim and keep only the known claim fields.
   *
   * :param args: Incoming fields.
   * :return: Cleaned fields.
   */
  normalizeFields(args) {
    const fields = {};
    for (const key of CLAIM_FIELDS) {
      fields[key] = String((args && args[key]) || "").trim();
    }
    return fields;
  }

  // ---- Page UI ------------------------------------------------------------

  /**
   * Wire the page's own buttons to the same methods the actions use.
   */
  bindUi() {
    const analyze = this.doc.getElementById("analyze-terms");
    if (analyze) {
      analyze.addEventListener("click", () => this.handleAnalyze());
    }
    const estimate = this.doc.getElementById("estimate-btn");
    if (estimate) {
      estimate.addEventListener("click", () => this.handleEstimate());
    }
    const draft = this.doc.getElementById("draft-letter");
    if (draft) {
      draft.addEventListener("click", () => this.handleDraftLetter());
    }
    const copy = this.doc.getElementById("copy-letter");
    if (copy) {
      copy.addEventListener("click", () => this.handleCopyLetter());
    }
    const download = this.doc.getElementById("download-letter");
    if (download) {
      download.addEventListener("click", () => this.handleDownloadLetter());
    }
  }

  /**
   * Fill the sample-policy select from the catalog.
   */
  renderPolicyOptions() {
    const select = this.doc.getElementById("policy-select");
    if (!select) {
      return;
    }
    for (const policy of samplePolicyCatalog()) {
      const option = this.doc.createElement("option");
      option.value = policy.id;
      option.textContent = policy.title;
      select.appendChild(option);
    }
    const estimateSelect = this.doc.getElementById("estimate-policy");
    if (estimateSelect) {
      for (const policy of samplePolicyCatalog()) {
        const option = this.doc.createElement("option");
        option.value = policy.id;
        option.textContent = policy.title;
        estimateSelect.appendChild(option);
      }
    }
  }

  /**
   * Read the selected sample policy (or pasted terms) and show its clauses.
   */
  handleAnalyze() {
    const select = this.doc.getElementById("policy-select");
    const pasted = this.doc.getElementById("pasted-terms");
    const result = this.doc.getElementById("terms-result");
    const policyId = select ? select.value : "";
    this.state.selectedPolicyId = policyId;
    this.state.pastedTerms = pasted ? pasted.value : "";
    if (result) {
      if (policyId) {
        const policy = this.readPolicy(policyId);
        if (policy.ok) {
          result.textContent = `${policy.title}\n${policy.disclaimer}\n\n${policy.clauses
            .map((clause) => `• ${clause.label}: ${clause.text}`)
            .join("\n")}`;
          return;
        }
      }
      result.textContent = this.state.pastedTerms
        ? "Pasted terms captured for this session. Paste the full text from your own confirmation; the sample library below lists demo clauses."
        : "Choose a sample policy above, or paste your own terms to review them on this page.";
    }
  }

  /**
   * Read the estimate form and run the demo estimate.
   */
  handleEstimate() {
    const amount = this.doc.getElementById("estimate-amount");
    const date = this.doc.getElementById("estimate-date");
    const region = this.doc.getElementById("estimate-region");
    const policy = this.doc.getElementById("estimate-policy");
    const result = this.doc.getElementById("estimate-result");
    const estimate = this.estimate({
      amount: amount ? amount.value : "",
      purchaseDate: date ? date.value : "",
      region: region ? region.value : "any",
      policyId: policy ? policy.value : "",
    });
    if (result) {
      if (!estimate.ok) {
        result.textContent = estimate.reason;
        return;
      }
      result.textContent = `${estimate.status}: refundable ${estimate.refundable} of ${estimate.amount} (${estimate.percentRefundable}%)\n${estimate.basis.join("\n")}\n\n${estimate.caveat}`;
    }
  }

  /**
   * Read the claim form and generate the local letter draft.
   */
  handleDraftLetter() {
    const fields = this.readClaimFormElements();
    const check = this.checkLetterReady({ ...fields, expectedVersion: this.state.version });
    const result = this.doc.getElementById("letter-result");
    if (!check.ok) {
      if (result) {
        result.textContent = check.reason;
      }
      return;
    }
    const receipt = this.draftLetter({ ...fields, expectedVersion: this.state.version });
    if (result) {
      result.textContent = receipt.ok
        ? receipt.letterDraft
        : receipt.reason;
    }
  }

  /**
   * Copy the latest draft to the clipboard, when the browser allows it.
   */
  handleCopyLetter() {
    if (!this.state.letterDraft || typeof navigator === "undefined" || !navigator.clipboard) {
      return;
    }
    navigator.clipboard.writeText(this.state.letterDraft).catch(() => {});
  }

  /**
   * Download the latest draft as a plain-text file, locally only.
   */
  handleDownloadLetter() {
    if (!this.state.letterDraft || typeof document === "undefined") {
      return;
    }
    const blob = new Blob([this.state.letterDraft], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "refund-radar-draft.txt";
    link.click();
    URL.revokeObjectURL(url);
  }

  /**
   * Read the claim form elements into a fields object.
   *
   * :return: Claim fields.
   */
  readClaimFormElements() {
    const ids = {
      name: "claim-name",
      email: "claim-email",
      seller: "claim-seller",
      orderRef: "claim-order-ref",
      item: "claim-item",
      summary: "claim-summary",
      desiredOutcome: "claim-outcome",
    };
    const fields = {};
    for (const [key, id] of Object.entries(ids)) {
      const el = this.doc.getElementById(id);
      fields[key] = el ? el.value : "";
    }
    return fields;
  }
}

/**
 * Starts the booking page. index.html loads this module.
 */
export class App {
  /** The running page, set when this module loads. */
  static page = null;

  /**
   * Create and start the page against the document.
   *
   * :param doc: Page document.
   * :return: The running page.
   */
  static start(doc) {
    const page = new RefundRadarPage(doc);
    page.start();
    return page;
  }
}

App.page = App.start(document);
