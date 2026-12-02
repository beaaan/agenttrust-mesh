/**
 * agent-trust.js — Reusable Zero-Dependency ES Module for the Open Agentic Web
 *
 * Implements:
 *  1. Open Agentic Web MVP 0.3 Conformance Auditor (`auditSpecCompliance`)
 *  2. NANDA-style Cryptographic `AgentFacts/v1` Attestation Signing & Verification
 *     using standard Web Crypto API (`ECDSA P-256` + `SHA-256`, Browser & Node 22+)
 *  3. Tamper Detection (`verifyAgentFacts`) comparing live manifest & network digests
 *  4. Cryptographic Human-in-the-Loop Receipt Guard (`createApprovalGuard`) for
 *     `irreversible` agent actions
 *
 * MIT License — shared freely for the Open Agentic Web community.
 */

const subtle = globalThis.crypto?.subtle;

function getEncoder() {
  return new TextEncoder();
}

function bytesToHex(bytes) {
  return Array.from(new Uint8Array(bytes))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function bytesToBase64Url(bytes) {
  const arr = new Uint8Array(bytes);
  let binary = "";
  for (let i = 0; i < arr.length; i++) {
    binary += String.fromCharCode(arr[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlToBytes(str) {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (str.length % 4)) % 4);
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

/**
 * Produces deterministic RFC-8785-style canonical JSON string with recursively sorted keys.
 */
export function canonicalizeJson(value) {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalizeJson(item)).join(",")}]`;
  }
  const keys = Object.keys(value).sort();
  const pairs = keys
    .filter((k) => value[k] !== undefined)
    .map((k) => `${JSON.stringify(k)}:${canonicalizeJson(value[k])}`);
  return `{${pairs.join(",")}}`;
}

/**
 * Computes SHA-256 hex digest over UTF-8 text or canonical JSON object.
 */
export async function sha256Hex(input) {
  if (!subtle) {
    throw new Error("Web Crypto subtle API unavailable in this environment");
  }
  const text = typeof input === "string" ? input : canonicalizeJson(input);
  const digest = await subtle.digest("SHA-256", getEncoder().encode(text));
  return bytesToHex(digest);
}

/**
 * Generates an ephemeral or session-scoped ECDSA P-256 keypair for AgentFacts signing.
 */
export async function generateTrustKeyPair() {
  if (!subtle) {
    throw new Error("Web Crypto subtle API unavailable");
  }
  const pair = await subtle.generateKey(
    { name: "ECDSA", namedCurve: "P-256" },
    true,
    ["sign", "verify"]
  );
  const publicKeyJwk = await subtle.exportKey("jwk", pair.publicKey);
  const keyFingerprint = (await sha256Hex(publicKeyJwk)).slice(0, 16);
  return {
    privateKey: pair.privateKey,
    publicKey: pair.publicKey,
    publicKeyJwk,
    keyId: `did:web:agenttrust:ecdsa-p256#${keyFingerprint}`,
  };
}

/**
 * Audits an Open Agentic Website against the Cognizant Open Agentic Web MVP 0.3 specification.
 *
 * @param {string} originUrl Base URL of the site (e.g. "https://example.org/app/")
 * @param {{
 *   manifest?: object | null,
 *   network?: object | null,
 *   nsdeploy?: object | null,
 *   mcp?: object | null,
 *   actions?: Array<{ name: string, effect?: string }> | null,
 *   hasBridge?: boolean,
 *   corsEnabled?: boolean,
 *   byokSupported?: boolean
 * }} artifacts
 */
export function auditSpecCompliance(originUrl, artifacts) {
  const manifest = artifacts?.manifest || null;
  const network = artifacts?.network || null;
  const nsdeploy = artifacts?.nsdeploy || null;
  const mcp = artifacts?.mcp || null;
  const actions = Array.isArray(artifacts?.actions) ? artifacts.actions : [];

  const networks = Array.isArray(manifest?.networks) ? manifest.networks : [];
  const primaryNet = networks[0] || null;
  const toolsList = Array.isArray(network?.tools) ? network.tools : [];

  const effectCounts = { read: 0, write: 0, irreversible: 0, undeclared: 0 };
  for (const act of actions) {
    if (act.effect === "read") effectCounts.read++;
    else if (act.effect === "write") effectCounts.write++;
    else if (act.effect === "irreversible") effectCounts.irreversible++;
    else effectCounts.undeclared++;
  }

  const checks = [
    {
      id: "manifest_valid",
      label: "Public agent-manifest.json with brand & networks[]",
      weight: 18,
      passed: Boolean(manifest && manifest.brand && primaryNet && primaryNet.name && primaryNet.front_man),
      detail: primaryNet ? `Network '${primaryNet.name}' (front_man: ${primaryNet.front_man})` : "Missing or malformed agent-manifest.json",
    },
    {
      id: "portable_network",
      label: "Resolved data-only .network.json portable agent graph",
      weight: 18,
      passed: Boolean(network && toolsList.length >= 1),
      detail: network ? `${toolsList.length} agent node(s) in portable graph` : "Missing resolved .network.json",
    },
    {
      id: "well_known_nsdeploy",
      label: ".well-known/nsdeploy.json peer discovery protocol (nsdeploy-link/v1)",
      weight: 14,
      passed: Boolean(nsdeploy && nsdeploy.protocol === "nsdeploy-link/v1" && Array.isArray(nsdeploy.exports) && nsdeploy.exports.length > 0),
      detail: nsdeploy ? `Exports: ${(nsdeploy.exports || []).map((e) => e.network).join(", ")}` : "Missing .well-known/nsdeploy.json",
    },
    {
      id: "byok_inference",
      label: "Pluggable BYOK inference router (Otari / OpenRouter / OpenAI)",
      weight: 12,
      passed: Boolean(artifacts?.byokSupported ?? (manifest?.deployment?.direct_byok || manifest?.llm_router?.byok_router)),
      detail: manifest?.llm_router?.byok_router ? `Router: ${manifest.llm_router.byok_router}` : "No BYOK router declared",
    },
    {
      id: "action_safety_effects",
      label: "Explicit action effect safety labels (read / write / irreversible)",
      weight: 14,
      passed: actions.length > 0 && effectCounts.undeclared === 0,
      detail:
        actions.length > 0
          ? `read=${effectCounts.read}, write=${effectCounts.write}, irreversible=${effectCounts.irreversible}, undeclared=${effectCounts.undeclared}`
          : "No typed site actions discovered",
    },
    {
      id: "peer_policy_guard",
      label: "Explicit peer_policy & trust boundary metadata",
      weight: 10,
      passed: Boolean(manifest?.peer_policy && typeof manifest.peer_policy.mode === "string"),
      detail: manifest?.peer_policy ? `Policy mode: ${manifest.peer_policy.mode}` : "Missing peer_policy trust boundary",
    },
    {
      id: "cross_site_bridge",
      label: "Cross-site action-bridge / agent-mcp interoperability",
      weight: 8,
      passed: Boolean(artifacts?.hasBridge || manifest?.actions?.bridge || mcp),
      detail: manifest?.actions?.bridge ? `Bridge: ${manifest.actions.bridge}` : "No cross-site bridge declared",
    },
    {
      id: "cors_hosting",
      label: "CORS / HTTPS open web accessibility",
      weight: 6,
      passed: Boolean(artifacts?.corsEnabled ?? (originUrl.startsWith("https://") || originUrl.startsWith("http://127.0.0.1") || originUrl.startsWith("http://localhost") || originUrl.startsWith("http://[::1]"))),
      detail: `Origin: ${originUrl}`,
    },
  ];

  const score = checks.reduce((sum, c) => sum + (c.passed ? c.weight : 0), 0);
  const grade =
    score >= 95 ? "A+" : score >= 88 ? "A" : score >= 78 ? "B+" : score >= 68 ? "B" : score >= 50 ? "C" : "F";

  return {
    specVersion: "open-agentic-web-mvp-0.3",
    originUrl,
    score,
    grade,
    conformant: score >= 80 && checks[0].passed && checks[1].passed,
    agentCount: toolsList.length,
    effectCounts,
    checks,
  };
}

/**
 * Signs a NANDA-compatible AgentFacts/v1 cryptographic trust attestation using Web Crypto ECDSA P-256.
 */
export async function signAgentFacts(originUrl, manifest, network, keyPair, compliance = null) {
  const manifestHash = await sha256Hex(manifest || {});
  const networkHash = await sha256Hex(network || {});
  const payload = {
    protocol: "nanda-agentfacts/v1",
    specProfile: "open-agentic-web-mvp-0.3",
    originUrl,
    brand: manifest?.brand || "Unknown Agentic Site",
    networkName: manifest?.networks?.[0]?.name || "unknown",
    frontMan: manifest?.networks?.[0]?.front_man || "unknown",
    manifestSha256: manifestHash,
    networkSha256: networkHash,
    complianceScore: compliance?.score ?? null,
    complianceGrade: compliance?.grade ?? null,
    keyId: keyPair.keyId,
    issuedAt: new Date().toISOString(),
  };

  const canonical = canonicalizeJson(payload);
  const sigBuf = await subtle.sign(
    { name: "ECDSA", hash: { name: "SHA-256" } },
    keyPair.privateKey,
    getEncoder().encode(canonical)
  );

  return {
    payload,
    algorithm: "ECDSA-P256-SHA256",
    publicKeyJwk: keyPair.publicKeyJwk,
    signature: bytesToBase64Url(sigBuf),
  };
}

/**
 * Cryptographically verifies an AgentFacts/v1 attestation AND compares its signed
 * SHA-256 digests against the live manifest & network to catch silent tampering.
 */
export async function verifyAgentFacts(attestation, currentManifest, currentNetwork) {
  try {
    const pubKey = await subtle.importKey(
      "jwk",
      attestation.publicKeyJwk,
      { name: "ECDSA", namedCurve: "P-256" },
      false,
      ["verify"]
    );
    const canonical = canonicalizeJson(attestation.payload);
    const sigBytes = base64UrlToBytes(attestation.signature);
    const signatureValid = await subtle.verify(
      { name: "ECDSA", hash: { name: "SHA-256" } },
      pubKey,
      sigBytes,
      getEncoder().encode(canonical)
    );

    const liveManifestHash = await sha256Hex(currentManifest || {});
    const liveNetworkHash = await sha256Hex(currentNetwork || {});
    const manifestIntact = liveManifestHash === attestation.payload.manifestSha256;
    const networkIntact = liveNetworkHash === attestation.payload.networkSha256;

    const valid = Boolean(signatureValid && manifestIntact && networkIntact);
    const reasons = [];
    if (!signatureValid) reasons.push("ECDSA P-256 signature invalid");
    if (!manifestIntact) reasons.push("Manifest SHA-256 mismatch (manifest modified after signing!)");
    if (!networkIntact) reasons.push("Network graph SHA-256 mismatch (agent instructions/tools modified after signing!)");

    return {
      valid,
      signatureValid,
      manifestIntact,
      networkIntact,
      liveManifestSha256: liveManifestHash,
      signedManifestSha256: attestation.payload.manifestSha256,
      liveNetworkSha256: liveNetworkHash,
      signedNetworkSha256: attestation.payload.networkSha256,
      reasons,
    };
  } catch (err) {
    return {
      valid: false,
      signatureValid: false,
      manifestIntact: false,
      networkIntact: false,
      reasons: [`Verification exception: ${err.message}`],
    };
  }
}

/**
 * Fetches live Open Agentic Web public artifacts from any CORS-enabled site origin.
 */
export async function fetchLiveAgenticSite(originUrl) {
  const base = originUrl.endsWith("/") ? originUrl : `${originUrl}/`;
  const tryJson = async (rel) => {
    try {
      const res = await fetch(new URL(rel, base).href, { mode: "cors" });
      if (!res.ok) return { ok: false, status: res.status, data: null };
      return { ok: true, status: res.status, data: await res.json() };
    } catch (err) {
      return { ok: false, status: 0, error: err.message, data: null };
    }
  };

  const [manifestRes, nsdeployRes, mcpRes] = await Promise.all([
    tryJson("agent-manifest.json"),
    tryJson(".well-known/nsdeploy.json"),
    tryJson("agent-mcp.json"),
  ]);

  let networkData = null;
  const hoconPath = manifestRes.data?.networks?.[0]?.hocon;
  if (hoconPath) {
    const netRes = await tryJson(hoconPath);
    networkData = netRes.data;
  }

  const actions = (manifestRes.data?.actions?.agentTools || []).map((name) => ({
    name,
    effect: /place|delete|register|pay|submit|transfer/i.test(name)
      ? "irreversible"
      : /add|set|update|issue|create/i.test(name)
        ? "write"
        : "read",
  }));

  const audit = auditSpecCompliance(base, {
    manifest: manifestRes.data,
    network: networkData,
    nsdeploy: nsdeployRes.data,
    mcp: mcpRes.data,
    actions,
    hasBridge: Boolean(manifestRes.data?.actions?.bridge),
    corsEnabled: manifestRes.ok || nsdeployRes.ok,
  });

  return {
    originUrl: base,
    manifest: manifestRes.data,
    network: networkData,
    nsdeploy: nsdeployRes.data,
    mcp: mcpRes.data,
    audit,
  };
}

/**
 * Creates a cryptographic human-approval receipt guard for irreversible agent actions.
 */
export function createApprovalGuard(keyPair) {
  return {
    async createReceipt(actionName, args, approverLabel = "human-visitor") {
      const receiptPayload = {
        protocol: "agenttrust-approval/v1",
        actionName,
        argsSha256: await sha256Hex(args || {}),
        approver: approverLabel,
        approvedAt: new Date().toISOString(),
        keyId: keyPair.keyId,
      };
      const sig = await subtle.sign(
        { name: "ECDSA", hash: { name: "SHA-256" } },
        keyPair.privateKey,
        getEncoder().encode(canonicalizeJson(receiptPayload))
      );
      return {
        payload: receiptPayload,
        signature: bytesToBase64Url(sig),
        publicKeyJwk: keyPair.publicKeyJwk,
      };
    },
    async verifyReceipt(receipt, expectedActionName, expectedArgs) {
      const expectedHash = await sha256Hex(expectedArgs || {});
      if (receipt.payload.actionName !== expectedActionName) return false;
      if (receipt.payload.argsSha256 !== expectedHash) return false;
      const pubKey = await subtle.importKey(
        "jwk",
        receipt.publicKeyJwk,
        { name: "ECDSA", namedCurve: "P-256" },
        false,
        ["verify"]
      );
      return subtle.verify(
        { name: "ECDSA", hash: { name: "SHA-256" } },
        pubKey,
        base64UrlToBytes(receipt.signature),
        getEncoder().encode(canonicalizeJson(receipt.payload))
      );
    },
  };
}
