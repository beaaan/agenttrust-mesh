# AgentTrust Mesh — Open Agentic Web Discovery, Conformance & Cryptographic Trust Hub

[![License: MIT](https://img.shields.io/badge/License-MIT-0f766e.svg)](LICENSE)

**AgentTrust Mesh** is a fully conforming **Open Agentic Website** (Cognizant Open Agentic Web MVP 0.3) and reusable community ES-module library (`sdk/agent-trust.js`) built for the **[Cognizant Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/)** (Cognizant AI Lab · MIT Media Lab Project NANDA · Mozilla Otari · AWS · UT Austin).

It solves the open agentic web's foundational **discovery + cryptographic verification** gap directly in the browser:
1. **Conforming 3-Agent Browser Network (`agenttrust_mesh.hocon` → `agenttrust_mesh.network.json`):**
   - `trust_orchestrator` (Frontman) → delegates to `discovery_auditor` & `crypto_verifier`, compiled and verified with Cognizant's official `build_network.mjs --check` (0 errors, 0 warnings).
   - Publishes all required Open Agentic Web artifacts: `agent-manifest.json`, `agenttrust_mesh.network.json`, `.well-known/nsdeploy.json`, `.well-known/nsdeploy-agent.json`, `agent-mcp.json`, `bridge/action-bridge.html`, and the unmodified official Cognizant `runtime/` (supporting Mozilla Otari, OpenRouter, OpenAI, Anthropic, and Gemini BYOK).
2. **NANDA-Compatible Web Crypto `AgentFacts/v1` Attestation & Tamper Detection:**
   - Generates real browser **ECDSA P-256 + SHA-256** cryptographic trust receipts over canonicalized manifest and portable network digests.
   - Detects silent manifest tampering or unauthorized destructive-tool injection in `< 5 ms`.
3. **Reusable Community Library (`sdk/agent-trust.js`, Zero Dependencies, MIT):**
   - Drop-in ES module for any Open Agentic Web developer: `auditSpecCompliance()`, `fetchLiveAgenticSite()`, `generateTrustKeyPair()`, `signAgentFacts()`, `verifyAgentFacts()`, and `createApprovalGuard()` for cryptographically signed human-in-the-loop receipts on `irreversible` actions.
4. **Dual-Mode Interactive Experience:**
   - **Instant 3-Agent Mesh (Zero API Key):** Run full multi-agent peer auditing, ECDSA signing, tamper simulation, and read-only negotiation immediately on load.
   - **Official Cognizant BYOK Runtime (`#agent-app`):** Connect Mozilla Otari (`otari.ai`), OpenRouter, OpenAI, Anthropic, or Gemini using the exact same `site-actions.js` (`website_*`) tools.

---

## Quick Start & Verification

```bash
# 1. Validate HOCON -> .network.json, .well-known/nsdeploy.json, agent-mcp.json, and bridge/
npm run check:network

# 2. Run Web Crypto ECDSA, tamper detection, approval guard & MVP 0.3 compliance tests
npm test

# 3. Serve locally with Cognizant's CORS-enabled server
npm run serve
# Open http://127.0.0.1:8088/
```

---

## License

Application code and `sdk/agent-trust.js` are released under the **MIT License** (`LICENSE`). The bundled `runtime/` directory preserves Cognizant AI Lab's unmodified open-source license (`runtime/LICENSE.txt`).
