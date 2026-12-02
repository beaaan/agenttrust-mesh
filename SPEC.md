# AgentTrust Mesh — Open Agentic Web Discovery, Cryptographic Trust & Cross-Site Negotiation Hub

**Hackathon:** [Cognizant Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/)  
**Sponsors & Judges:** Cognizant AI Lab (Babak Hodjat), MIT Media Lab Project NANDA (Ramesh Raskar), UT Austin (Risto Miikkulainen), Mozilla Otari, AWS  
**Prize Pool:** `$10,000 USD` cash (`$5,000 / $3,000 / $2,000` + Mozilla Otari credits)  
**Deadline:** Mon, Jan 11, 2027 @ 08:00 PST (`16:00 UTC`)  
**Target Live URL (GitHub Pages):** `https://beaaan.github.io/agenttrust-mesh/`

---

## 1. Conformance to Official Open Agentic Web MVP 0.3 Specification

Audited verbatim against `cognizant-ai-labs/agentic-web` (`docs/worldwide_agentic_web_mvp_spec.md`, `skills/agentify-website/runtime/`, `scripts/build_network.mjs`):

| Required Artifact | Implementation in **AgentTrust Mesh** |
|---|---|
| Public conforming `.json` agent network | `agenttrust_mesh.network.json` compiled from 3-agent HOCON source `agenttrust_mesh.hocon` via Cognizant's official `build_network.mjs` and verified with `--check` |
| Official browser `runtime/` | Unmodified Cognizant Open Agentic Web browser runtime (`runtime/`) with BYOK model settings (Mozilla Otari, OpenRouter, OpenAI, Anthropic, Gemini) |
| Manifest & discovery endpoints | `agent-manifest.json`, `agent-mcp.json`, `.well-known/nsdeploy.json`, `.well-known/nsdeploy-agent.json`, `bridge/action-bridge.html` |
| Interactive user & agent UI | Full browser application (`index.html`, `styles.css`, `app.js`, `site-actions.js`, `site.js`) + dual-mode **Instant Deterministic Agent Mesh** (zero API key required!) AND live **Cognizant BYOK Multi-Agent Assistant** sharing the same `website_*` actions |
| Community Reusable Library (*Potential Impact* rubric!) | Zero-dependency ES module **`sdk/agent-trust.js`** enabling any Open Agentic Web developer to audit MVP 0.3 conformance, issue/verify Web Crypto `ECDSA P-256` + `SHA-256` NANDA-compatible `AgentFacts` attestations, and wrap irreversible actions in signed approval receipts |

---

## 2. Multi-Agent Network Architecture (`agenttrust_mesh.hocon`)

Three specialized agents running in the visitor's browser:
1. **`trust_orchestrator` (Frontman):** Coordinates visitor and cross-site peer queries, delegates discovery/audit work to `discovery_auditor` and cryptographic attestation/tamper verification to `crypto_verifier`, and strictly grounds answers in `website_*` tool outputs.
2. **`discovery_auditor` (Sub-Agent):** Inspects Open Agentic Web sites (`website_inspect_site`, `website_list_directory`, `website_compare_peers`), grading MVP 0.3 compliance across 8 concrete checks (manifest, resolved `.network.json`, `.well-known/nsdeploy.json`, `agent-mcp.json`, action safety annotations, HTTPS/CORS readiness, irreversible-action confirmation guard, and prompt-injection hygiene).
3. **`crypto_verifier` (Sub-Agent):** Uses native Web Crypto API (`website_issue_attestation`, `website_verify_attestation`, `website_simulate_tamper`) to generate & verify NANDA-style cryptographic **AgentFacts Trust Receipts** (`ECDSA P-256` signature over canonical `SHA-256` manifest + capability digest) and demonstrate instant cryptographic rejection when a peer's manifest is tampered with.

---

## 3. Site Operations Exposed as `website_*` Tools (`site-actions.js`)

| Tool Name | Safety Class | Description |
|---|---|---|
| `list_directory` | `read` | Returns all indexed agentic web peers with trust scores, spec grades, capabilities, and attestation status |
| `inspect_site` | `read` | Audits a peer (pre-indexed or live-fetched public URL!) across 8 Open Agentic Web MVP 0.3 compliance checks |
| `compare_peers` | `read` | Compares peer sites by capability, trust score, and destructive-action risk for safe multi-agent task delegation |
| `issue_attestation` | `write` | Generates a real browser Web Crypto `ECDSA P-256` + `SHA-256` signed NANDA-style `AgentFacts` attestation for a site |
| `verify_attestation` | `read` | Cryptographically verifies an `AgentFacts` signature against the site's canonical manifest digest (detecting tampering!) |
| `register_peer` | `irreversible` | Registers a newly audited peer into the local directory after human confirmation receipt |

---

## 4. Verification Plan
1. **Official Cognizant Spec Build Check:** `node tools/cognizant-build_network.mjs agenttrust_mesh.hocon --manifest agent-manifest.json --check` -> **0 errors**.
2. **SDK & Crypto Unit Tests (`node --test tests/sdk.test.mjs`):** Verifies Web Crypto ECDSA P-256 signing, verification, tamper rejection, MVP 0.3 compliance scoring, and cryptographic human-approval guard (`sdk/agent-trust.js`).
3. **Playwright Live Browser E2E + `< 2 min` HD Demo Video (`tools/qa_and_record.py`):** Serves site with Cognizant's CORS-enabled server, tests desktop `1280×720` & mobile `390×844` (0 console/page errors, 0 horizontal overflow), exercises live self-audit of `/.well-known/nsdeploy.json` & `/agent-manifest.json`, issues & verifies Web Crypto `AgentFacts` attestation, triggers live tamper-detection alert, runs Instant Multi-Agent Negotiation, verifies Cognizant `runtime/` BYOK Otari settings panel mounts cleanly, and records crisp `< 90s` `1280×720` H.264 MP4 (`demo/agenttrust-demo.mp4`).
