# Refund Radar — Open Agentic Web Challenge demo prototype

**Live site (HTTPS):** <https://ddqljyb129.github.io/> ·
**Pages repository:** <https://github.com/DDQLJYB129/DDQLJYB129.github.io> ·
**Source mirror:** <https://github.com/DDQLJYB129/refund-radar>

**Refund Radar** is a static, multi-agent demo website for the Open Agentic Web Challenge.
It walks a visitor through the refund/return workflow on one page:

1. Read a return/refund clause (pick a self-written **sample policy** or paste your own).
2. Compare it against public, checkable reference rules (with official source links).
3. Run a transparent demo estimate of a possible refund.
4. Draft a consumer letter **locally in the browser** — copy or download it yourself.

> **Not legal advice.** All sample policies are **Sample terms (demo only)** and do not
> describe any real retailer, airline, hotel or subscription service. Rule mappings are
> illustrations; eligibility depends on the full terms, the seller and the applicable law.
> The letter draft stays in this browser session: it is not uploaded, saved to a server or
> submitted anywhere. No account, payment card or password is collected.

Team: 待到秋来九月八 / Daidao Qiulai Jiuyueba.

---

## 1. Prerequisites

- Node.js 22.x (developed on v22.24.0) and `git`.
- A Chromium/Chrome binary for the conformance check (see the browser-version caveat in
  §2.4; the reference run used Chrome for Testing 131.0.6724.0).
- The official reference repo (`cognizant-ai-labs/agentic-web`, read-only) cloned next to
  this site as `../99_参考_agentic-web/`; this site does not modify it.
- Layout: in the working workspace the site lives in `02_作品_RefundRadar/`; in the public
  repositories (`DDQLJYB129.github.io` serves the site, `DDQLJYB129/refund-radar` mirrors
  the source) the site files are the repository root. Commands below use the repository-root
  layout — prepend `02_作品_RefundRadar/` when running from the workspace folder.

## 2. Build, test and serve

Run all commands from the site root (the folder that has `index.html`).

```bash
git clone https://github.com/cognizant-ai-labs/agentic-web.git ../99_参考_agentic-web
```

### 2.1 Build the agent network (HOCON → generated files)

```bash
node ../99_参考_agentic-web/skills/agentify-website/scripts/build_network.mjs \
  refund_radar.hocon --manifest agent-manifest.json --check
```

`--check` verifies the network, manifest and generated files and prints no ERROR/WARNING
when clean. Generated files (do not hand-edit):

- `refund_radar.network.json`, `agent-mcp.json`
- `.well-known/nsdeploy.json`, `.well-known/nsdeploy-agent.json`
- `bridge/action-bridge.html`, `bridge/agent-manifest.json`

### 2.2 Unit tests

```bash
node --test "tests/*.test.mjs"
```

Covers every action: reads, the write action, the irreversible action (confirmation and
decline), bad-input rejection, dialog words, and that no template text remains.

### 2.3 Serve the static site locally

```bash
node ../99_参考_agentic-web/skills/agentify-website/scripts/serve_site.mjs . --port 8123
```

Then open `http://127.0.0.1:8123/`. The site works without any LLM key for the human flow;
the assistant panel asks for the visitor's own BYOK provider key before it calls a model.

### 2.4 Conformance check

```bash
# local HTTP
node ../99_参考_agentic-web/conformance/check_site.mjs \
  http://127.0.0.1:8123/ --local-site --scripted-only --chrome <chrome-binary>
# live HTTPS site (published files + page check)
node ../99_参考_agentic-web/conformance/check_site.mjs \
  https://ddqljyb129.github.io/ --scripted-only --chrome <chrome-binary>
```

Recorded results (2026-12-30; raw logs in the workspace folder `验收日志/`, not part of the
public repo):

- **Local `http://127.0.0.1:8123/`, Chrome for Testing 131.0.6724.0: `Result: PASS`.**
  S1–S2, M1–M5, L1, N1–N12, F1, R1, P1, P3, P5, P6 PASS; P4 INFO ("returned an error,
  and nothing was sent" — the scripted call passes empty fields and the page refuses an
  incomplete draft before asking); P2 skipped because `--scripted-only` was used; S2 WARN
  only because the address is local http.
- **Live `https://ddqljyb129.github.io/`, Chrome 131: every published-file check PASS**
  (S1, S2, M1–M5, L1, N1–N12, F1, R1; `Access-Control-Allow-Origin: *` on manifest,
  network and runtime files). The live page check was retried but this sandbox's egress
  gateway intermittently drops single requests (`503 upstream connect error / connection
  timeout` on one of the ~40 files a page visit loads), which the check reports as
  "file not served". When the page does load, local and live runs differ only by origin:
  a direct Playwright probe of the live URL shows the page boots, accepts the key and
  POSTs to `https://api.otari.ai/api/v1/chat/completions`.

**Browser-version caveat:** use a Chrome/Chromium build where the conformance driver sees
its own `data-agent-check` marks. With Chromium 146 (the sandbox default) the checker's
isolated-world registry ends up pointing at an empty `about:blank`-style world created
after navigation, so its `scan()` returns null and the page check reports "no visible text
field; 0 visible buttons and links". The official `examples/` sites fail the same way in
that browser, so it is a checker × browser-version interaction, not a site defect; Chrome
for Testing 131.0.6724.0 passes the full page flow.

## 3. Network structure

Network name: `refund_radar`. Front agent: `refund_radar_assistant`. The manifest declares
the network, front agent, BYOK router, a closed peer policy and the local-only site actions.

| Agent | Role | Tools (as `website_<action>`) |
|---|---|---|
| `refund_radar_assistant` (front) | Answers the visitor; delegates clause reading, rule matching, estimating and letter drafting to specialists. | `website_list_sample_policies`, `website_read_policy`, `website_lookup_rules`, `website_estimate_refund`, `website_get_claim`, plus the four specialist agents. |
| `radar_terms_reader` | Reads the sample-policy library and returns one policy's clauses. | `website_list_sample_policies`, `website_read_policy` |
| `radar_rules_checker` | Matches public reference rules to a category/region and returns official source links. | `website_lookup_rules` |
| `radar_calculator` | Runs the demo estimate over the sample terms. | `website_estimate_refund` |
| `radar_letter_writer` | Reads the form, fills the draft, and generates the local letter draft. | `website_get_claim`, `website_fill_claim_form`, `website_draft_letter` |

## 4. Site actions

Each action wraps a method of the running page object (`App.page` in `js/app.js`), so the
AI tools and the page's own buttons share one set of rules. Reads change nothing; the write
action is undoable; the irreversible action opens the runtime's own confirmation dialog and
uses a fresh `expectedVersion` so a stale or half-filled form is refused.

| Action name | Tool name | Effect | Wrapped function (`site-actions.js`) | Purpose |
|---|---|---|---|---|
| `list_sample_policies` | `website_list_sample_policies` | read | `App.page.listPolicies()` | List the self-written sample policies (id, title, category, disclaimer). |
| `read_policy` | `website_read_policy` | read | `App.page.readPolicy(policyId)` | Return one sample policy's structured clauses; refuse an unknown id. |
| `lookup_rules` | `website_lookup_rules` | read | `App.page.lookupRules({category, region})` | Return public reference rules matching a category/region, each with official URL and a non-legal-advice note. |
| `estimate_refund` | `website_estimate_refund` | read | `App.page.estimate({amount, purchaseDate, region, policyId})` | Run the demo estimate; only updates this session's last estimate (no disk/server/upload); invalid amount/date refused. |
| `get_claim` | `website_get_claim` | read | `App.page.getClaim()` | Read the current draft form, latest letter draft and version (used before drafting). |
| `fill_claim_form` | `website_fill_claim_form` | write | `App.page.fillClaimForm(fields)` | Fill the on-page draft form; visitor can clear it; bad email refused without changing state. |
| `draft_letter` | `website_draft_letter` | irreversible | `App.page.draftLetter(args)` | Generate the local letter draft after the visitor confirms; stale version or missing required fields refused. |

## 5. Source layout

```
02_作品_RefundRadar/
├── index.html               # Single-page human flow + assistant mount
├── styles.css               # Site styles + assistant --ns-* theme variables
├── site.js                  # AssistantMount: greeting, DIALOGS, review/confirm, runtime control marks
├── site-actions.js          # Registers the 7 site actions with the runtime
├── refund_radar.hocon       # Network source of truth (agents, tools, grounding rules)
├── agent-manifest.json      # Manifest: network, router, peers, theme, actions
├── links.json               # nsdeploy-link/v1 link declarations
├── LICENSE                  # Apache-2.0 license for the project's own work
├── NOTICE.md                # Upstream attribution and third-party license notes
├── js/
│   ├── app.js               # Running page object: state, UI bindings, read/write/draft methods
│   ├── sample-policies.js   # 5 self-written sample policies (Sample terms, demo only)
│   ├── rules-reference.js   # 4 real public reference rules with official source URLs
│   ├── refund-engine.js     # Demo estimate engine, field validation, letter builder
├── runtime/                 # Reference runtime copied verbatim from the skill (do not edit)
├── tests/                   # Node test suite + stubs/scripted model
├── screenshots/              # Real-page screenshots used for review
└── bridge/ .well-known/      # Build-generated (do not hand-edit)
```

## 6. Red lines and guardrails implemented

- **No real company policy or data.** The 5 sample policies are self-written demo text,
  labelled "Sample terms (demo only)" on the page and in the data.
- **Real, checkable rules only.** The reference panel links to official sources:
  EU Directive 2011/83/EU (14-day withdrawal), EU Reg. (EC) 261/2004 (air passenger
  refunds/re-routing), US FTC Cooling-Off Rule (16 CFR Part 429), and the US DOT 24-hour
  reservation hold/refund page. Each mapping is labelled an illustration, not legal advice.
- **No personal data leaves the page.** The claim/letter form lives in the page session;
  no field is written to disk, uploaded or submitted.
- **No API key in files.** BYOK only: the runtime asks the visitor for their own provider
  key; no key/token is written into any source file or the frontend.
- **Assistant failure is non-blocking.** If the runtime cannot boot, the status line says so
  and the human flow still works end to end.

## 7. Known limitations

- The estimate is a transparent demo model over the sample terms; it does not read real
  seller policies or decide eligibility.
- The site cannot contact a seller, read a real order account, submit a claim, or process a
  refund; the agent says so plainly instead of improvising.
- Published deployment must use HTTPS; the local http check only warns about this.
- The reference rules cover EU/US topics only; other jurisdictions are out of scope.

## 8. License / Attribution

- **Project's own work** — this site's code, sample policy text and page copy are licensed
  under the Apache License, Version 2.0. See `LICENSE`. Copyright holder:
  Team: 待到秋来九月八 / Daidao Qiulai Jiuyueba.
- **Upstream reference** — `runtime/` is the reference browser runtime copied verbatim
  from `cognizant-ai-labs/agentic-web` (Apache-2.0), kept unmodified; its license text is
  retained in `runtime/LICENSE.txt`. `bridge/`, `.well-known/` and the generated network
  files derive from the upstream skill's templates and scripts. Full attribution and
  third-party notes are in `NOTICE.md`.

## 9. Public deployment

- **Live URL:** <https://ddqljyb129.github.io/> — GitHub Pages, HTTPS, public, served from
  the `main` branch root of `DDQLJYB129/DDQLJYB129.github.io`; GitHub Pages sends
  `Access-Control-Allow-Origin: *` for the manifest, network file and runtime modules.
- **Source mirror:** `DDQLJYB129/refund-radar` — same site files; its workflow runs
  `sha256sum -c runtime.sha256` and `node --test "tests/*.test.mjs"` on every push.
- **Runtime provenance:** `runtime/` is copied verbatim from
  `cognizant-ai-labs/agentic-web` at commit `7d00d2bb923befe3646601a513a8fcd0c816bb74`;
  `runtime.sha256` pins the SHA-256 of all 39 runtime files and every deployment verifies
  it (`sha256sum -c runtime.sha256`).
- **Update flow:** edit the files in this folder, run the build/check/tests above, then
  push the same files to both repositories (pushing to `DDQLJYB129.github.io` alone is
  enough to rebuild the live site).
