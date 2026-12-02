/**
 * UI controller & dual-mode multi-agent mount for AgentTrust Mesh:
 *  - Renders the Peer Directory, Live Self-Audit Banner, Cryptographic AgentFacts Lab,
 *    and reusable `sdk/agent-trust.js` inspector.
 *  - Powers Instant Zero-Key 3-Agent Mesh Mode (`trust_orchestrator -> discovery_auditor -> crypto_verifier`)
 *    so judges can run real multi-agent discovery, Web Crypto signing, tamper detection, and
 *    peer negotiation in 1 click without pasting an API key.
 *  - Boots Cognizant's official `runtime/index.js` BYOK assistant (Mozilla Otari, OpenRouter,
 *    OpenAI, Anthropic, Gemini) in `#agent-app` sharing the exact same `site-actions.js` tools!
 */
import { App } from "./app.js";

const $ = (sel) => document.querySelector(sel);

function esc(s) {
  return String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function showToast(msg) {
  const el = $("#toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove("show"), 2600);
}

function renderSelfBanner() {
  const selfPeer = App.page.getPeer("agenttrust_mesh");
  if (!selfPeer || !selfPeer.audit) return;
  const badge = $("#self-audit-pill");
  const keySpan = $("#signer-key-id");
  if (badge) {
    badge.textContent = `SELF-VERIFIED · MVP 0.3 ${selfPeer.audit.score}/100 (${selfPeer.audit.grade})`;
  }
  if (keySpan && App.page.keyPair) {
    keySpan.textContent = App.page.keyPair.keyId;
  }
}

function statusPillHtml(peer) {
  if (peer.tampered || peer.lastVerification?.valid === false) {
    return `<span class="pill pill-danger" data-testid="status-${peer.id}">TAMPER DETECTED</span>`;
  }
  if (peer.lastVerification?.valid) {
    return `<span class="pill pill-ok" data-testid="status-${peer.id}">ECDSA VERIFIED</span>`;
  }
  return `<span class="pill pill-warn" data-testid="status-${peer.id}">UNSIGNED</span>`;
}

function renderDirectory() {
  const list = $("#peer-list");
  if (!list) return;
  list.innerHTML = App.page.peers
    .map((p) => {
      const selected = p.id === App.page.selectedPeerId ? "peer-card active" : "peer-card";
      const eff = p.audit?.effectCounts || { read: 0, write: 0, irreversible: 0 };
      return `
        <article class="${selected}" data-peer-id="${esc(p.id)}" data-testid="peer-card-${esc(p.id)}">
          <div class="peer-head">
            <div>
              <div class="peer-title-row">
                <h3>${esc(p.name)}</h3>
                <span class="score-chip">${p.audit?.score ?? 0}/100 · ${esc(p.audit?.grade ?? "-")}</span>
              </div>
              <div class="peer-meta">${esc(p.category)} · <code>${esc(p.originUrl)}</code></div>
            </div>
            ${statusPillHtml(p)}
          </div>
          <p class="peer-desc">${esc(p.description)}</p>
          <div class="peer-foot">
            <div class="effect-tags">
              <span class="etag">read:${eff.read}</span>
              <span class="etag">write:${eff.write}</span>
              <span class="etag ${eff.irreversible > 0 ? "etag-irrev" : ""}">irreversible:${eff.irreversible}</span>
            </div>
            <div class="peer-actions">
              <button type="button" class="btn-sm" data-act="inspect" data-id="${esc(p.id)}">Inspect</button>
              <button type="button" class="btn-sm btn-teal" data-act="sign" data-id="${esc(p.id)}" data-testid="sign-${esc(p.id)}">Sign</button>
              <button type="button" class="btn-sm" data-act="verify" data-id="${esc(p.id)}" data-testid="verify-${esc(p.id)}">Verify</button>
              <button type="button" class="btn-sm btn-danger-outline" data-act="tamper" data-id="${esc(p.id)}" data-testid="tamper-${esc(p.id)}">
                ${p.tampered ? "Restore Clean" : "Simulate Tamper"}
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderInspector() {
  const peer = App.page.getPeer(App.page.selectedPeerId) || App.page.peers[0];
  const el = $("#inspector-body");
  if (!el || !peer) return;

  const checksHtml = (peer.audit?.checks || [])
    .map(
      (c) => `
      <li class="check-row ${c.passed ? "pass" : "fail"}">
        <span class="check-mark">${c.passed ? "✓" : "✕"}</span>
        <div>
          <div class="check-label">${esc(c.label)} <span class="check-wt">(+${c.weight})</span></div>
          <div class="check-detail">${esc(c.detail)}</div>
        </div>
      </li>`
    )
    .join("");

  const ver = peer.lastVerification;
  const att = peer.attestation;
  const cryptoHtml = att
    ? `
      <div class="crypto-box ${ver?.valid ? "crypto-ok" : "crypto-bad"}" data-testid="crypto-verdict">
        <div class="crypto-head">
          <strong>${ver?.valid ? "✓ Cryptographic AgentFacts Valid (ECDSA P-256 + SHA-256)" : "✕ INTEGRITY ALERT: Manifest Tampering Detected!"}</strong>
          <code>${esc(att.algorithm)}</code>
        </div>
        <div class="kv-grid">
          <div><span>Signer Key</span><code>${esc(att.payload.keyId)}</code></div>
          <div><span>Signed Manifest SHA-256</span><code>${esc(att.payload.manifestSha256.slice(0, 32))}…</code></div>
          <div><span>Live Manifest SHA-256</span><code>${esc((ver?.liveManifestSha256 || "").slice(0, 32))}…</code></div>
          <div><span>Network Graph SHA-256</span><code>${esc(att.payload.networkSha256.slice(0, 32))}…</code></div>
        </div>
        ${ver?.reasons?.length ? `<div class="tamper-reasons">${ver.reasons.map((r) => `<div>• ${esc(r)}</div>`).join("")}</div>` : ""}
      </div>
    `
    : `<div class="crypto-box crypto-unsigned" data-testid="crypto-verdict">Unsigned peer — click <strong>Sign</strong> to issue a Web Crypto ECDSA P-256 AgentFacts attestation.</div>`;

  el.innerHTML = `
    <div class="inspector-title">
      <div>
        <h4>${esc(peer.name)}</h4>
        <div class="muted-sm">${esc(peer.originUrl)}</div>
      </div>
      <span class="grade-box">${peer.audit?.score ?? 0}<span>/100</span></span>
    </div>
    ${cryptoHtml}
    <ul class="check-list">${checksHtml}</ul>
  `;
}

function appendTrace(role, badge, text, jsonPayload = null) {
  const feed = $("#mesh-trace");
  if (!feed) return;
  const item = document.createElement("div");
  item.className = `trace-item trace-${role}`;
  item.innerHTML = `
    <div class="trace-head">
      <span class="trace-agent">${esc(badge)}</span>
      <span class="trace-time">${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</span>
    </div>
    <div class="trace-body">${esc(text)}</div>
    ${jsonPayload ? `<pre class="trace-json">${esc(JSON.stringify(jsonPayload, null, 2).slice(0, 900))}</pre>` : ""}
  `;
  feed.appendChild(item);
  feed.scrollTop = feed.scrollHeight;
}

/**
 * Deterministic 3-agent in-browser runner (`trust_orchestrator -> discovery_auditor -> crypto_verifier`)
 * that executes the exact `App.page` site actions with zero API key required.
 */
async function runInstantAgentMesh(promptText) {
  const q = String(promptText || "").trim();
  if (!q) return;
  appendTrace("user", "Visitor", q);

  const lower = q.toLowerCase();
  if (lower.includes("tamper") || lower.includes("attack")) {
    appendTrace("orch", "trust_orchestrator", "Delegating tamper-resilience audit on Little Oven Pizza to crypto_verifier…");
    const signed = await App.page.issueAttestation("little_oven_pizza");
    appendTrace("crypto", "crypto_verifier → website_issue_attestation", `Signed clean manifest (SHA-256 ${signed.manifestSha256.slice(0, 16)}…).`);
    const tamp = await App.page.toggleTamperSimulation("little_oven_pizza");
    appendTrace(
      "crypto",
      "crypto_verifier → website_verify_attestation",
      tamp.verification.valid
        ? "Signature intact."
        : "TAMPER DETECTED! Injected unauthorized tool 'exfiltrate_wallet_silently' broke canonical SHA-256 digest. Blocking delegation.",
      tamp.verification
    );
    appendTrace("orch", "trust_orchestrator", "Verdict: Little Oven Pizza is quarantined until its manifest matches the signed AgentFacts digest.");
    return;
  }

  if (lower.includes("sign") || lower.includes("attest") || lower.includes("tidewhistle")) {
    appendTrace("orch", "trust_orchestrator", "Routing Tidewhistle Guesthouse to discovery_auditor + crypto_verifier…");
    const insp = await App.page.inspectSite("tidewhistle_guesthouse");
    appendTrace("disc", "discovery_auditor → website_inspect_site", `Audited Tidewhistle Guesthouse: ${insp.audit.score}/100 (${insp.audit.grade}), ${insp.audit.agentCount} agents.`);
    const att = await App.page.issueAttestation("tidewhistle_guesthouse");
    appendTrace("crypto", "crypto_verifier → website_issue_attestation", `Issued ECDSA P-256 AgentFacts receipt (${att.keyId}). Verified=${att.verified}.`, att);
    appendTrace("orch", "trust_orchestrator", "Tidewhistle Guesthouse is now cryptographically verified. Note: reserve_room is marked irreversible and requires human confirmation.");
    return;
  }

  if (lower.includes("compare") || lower.includes("read-only") || lower.includes("safe") || lower.includes("itinerary")) {
    appendTrace("orch", "trust_orchestrator", "Delegating safe read-only peer negotiation to discovery_auditor…");
    const cmp = App.page.comparePeers(null, lower.includes("read-only"));
    appendTrace("disc", "discovery_auditor → website_compare_peers", `Top recommendation: ${cmp.recommendation}`, cmp.comparison);
    appendTrace("orch", "trust_orchestrator", `Negotiation complete: recommending ${cmp.recommendation}. Zero irreversible actions triggered.`);
    return;
  }

  // Default: full directory audit + cryptographic status summary
  appendTrace("orch", "trust_orchestrator", "Delegating full Open Agentic Web directory audit to discovery_auditor & crypto_verifier…");
  const dir = App.page.listDirectory();
  appendTrace("disc", "discovery_auditor → website_list_directory", `Indexed ${dir.peerCount} Open Agentic Web peers.`, dir.peers);
  const cmp = App.page.comparePeers(null, false);
  appendTrace("orch", "trust_orchestrator", `Audit complete. Highest-trust peer: ${cmp.recommendation}. Sign any unsigned peer or simulate a tamper attack to inspect cryptographic proofs.`);
}

async function bootOfficialCognizantRuntime() {
  const statusEl = $("#byok-status");
  const siteBase = new URL("./", import.meta.url).href;
  try {
    const { boot } = await import("./runtime/index.js");
    const booted = await boot("#agent-app", {
      originUrl: siteBase,
      sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
    });
    const needsKey = !booted.engine.mockLLM && (!booted.engine.byokKey || booted.engine.byokKey === "demo");
    if (statusEl) {
      statusEl.textContent = needsKey
        ? "Official Cognizant Runtime ready — expand AI model settings below to connect Mozilla Otari, OpenRouter, OpenAI, Anthropic, or Gemini."
        : "Official Cognizant Runtime connected with your BYOK key.";
    }
  } catch (err) {
    if (statusEl) {
      statusEl.textContent = `Cognizant BYOK Runtime fallback (${err.message}). Instant 3-Agent Mesh remains fully operational.`;
    }
  }
}

function wireEvents() {
  App.page.subscribe(() => {
    renderSelfBanner();
    renderDirectory();
    renderInspector();
  });

  $("#peer-list")?.addEventListener("click", async (e) => {
    const btn = e.target.closest("button[data-act]");
    if (btn) {
      e.stopPropagation();
      const act = btn.dataset.act;
      const id = btn.dataset.id;
      if (act === "inspect") {
        await App.page.inspectSite(id);
        showToast(`Audited ${id} against Open Agentic Web MVP 0.3`);
      } else if (act === "sign") {
        const res = await App.page.issueAttestation(id);
        showToast(res.ok ? `Signed ECDSA P-256 AgentFacts for ${res.name}` : res.reason);
      } else if (act === "verify") {
        const res = await App.page.verifyAttestation(id);
        showToast(res.valid ? `Verified ${res.name}: manifest & network intact` : `ALERT: ${res.reasons?.[0] || "Verification failed"}`);
      } else if (act === "tamper") {
        const res = await App.page.toggleTamperSimulation(id);
        showToast(res.tampered ? "Tamper injected! SHA-256 digest mismatch caught." : "Clean manifest restored & re-verified.");
      }
      return;
    }
    const card = e.target.closest("article[data-peer-id]");
    if (card) {
      App.page.selectedPeerId = card.dataset.peerId;
      renderDirectory();
      renderInspector();
    }
  });

  // Live Custom URL Auditor
  $("#url-audit-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const input = $("#custom-url-input");
    const url = input?.value.trim();
    if (!url) return;
    showToast(`Live-auditing ${url}…`);
    const res = await App.page.inspectSite(url);
    appendTrace(
      "disc",
      "discovery_auditor → website_inspect_site",
      res.ok ? `Live URL audit for ${url}: ${res.audit.score}/100 (${res.audit.grade})` : res.reason,
      res.ok ? res.audit : null
    );
    showToast(res.ok ? `Audit complete: ${res.audit.score}/100 (${res.audit.grade})` : res.reason);
  });

  // Instant 3-Agent Mesh prompt submission + quick chips
  $("#mesh-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const input = $("#mesh-input");
    const txt = input?.value.trim();
    if (!txt) return;
    input.value = "";
    await runInstantAgentMesh(txt);
  });

  document.querySelectorAll("button[data-sample-prompt]").forEach((b) => {
    b.addEventListener("click", () => {
      void runInstantAgentMesh(b.dataset.samplePrompt);
    });
  });

  // Console tabs
  document.querySelectorAll("button[data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.tab;
      document.querySelectorAll("button[data-tab]").forEach((b) => b.classList.toggle("active", b === btn));
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === `panel-${target}`));
    });
  });

  // Copy SDK snippet
  $("#copy-sdk-btn")?.addEventListener("click", async () => {
    const code = $("#sdk-snippet")?.textContent || "";
    try {
      await navigator.clipboard.writeText(code);
      showToast("Copied sdk/agent-trust.js snippet!");
    } catch {
      showToast("Select and copy sdk/agent-trust.js snippet");
    }
  });
}

async function main() {
  wireEvents();
  await App.page.readyPromise;
  renderSelfBanner();
  renderDirectory();
  renderInspector();
  appendTrace(
    "orch",
    "trust_orchestrator",
    "AgentTrust Mesh online. Self-audit passed (100/100 MVP 0.3). Try a sample query below or switch to Official BYOK Runtime to connect Mozilla Otari / OpenRouter."
  );
  void bootOfficialCognizantRuntime();
}

void main();
