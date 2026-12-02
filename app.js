/**
 * Core browser application state and shared operations for AgentTrust Mesh.
 * Exported as `App.page` so BOTH the interactive UI buttons and Cognizant's
 * `site-actions.js` (`website_*` tools) share one single source of truth.
 */
import {
  auditSpecCompliance,
  createApprovalGuard,
  fetchLiveAgenticSite,
  generateTrustKeyPair,
  signAgentFacts,
  verifyAgentFacts,
} from "./sdk/agent-trust.js";

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function buildSeedPeers(selfOrigin) {
  return [
    {
      id: "agenttrust_mesh",
      name: "AgentTrust Mesh (Self-Node)",
      originUrl: selfOrigin,
      category: "Discovery & Cryptographic Trust",
      description: "Live Open Agentic Web conformance auditor, NANDA AgentFacts signer, and cross-site trust hub.",
      liveFetched: false,
      tampered: false,
      manifest: null,
      network: null,
      nsdeploy: null,
      mcp: null,
      actions: [
        { name: "list_directory", effect: "read" },
        { name: "inspect_site", effect: "read" },
        { name: "compare_peers", effect: "read" },
        { name: "issue_attestation", effect: "write" },
        { name: "verify_attestation", effect: "read" },
        { name: "register_peer", effect: "irreversible" },
      ],
      audit: null,
      attestation: null,
      lastVerification: null,
    },
    {
      id: "little_oven_pizza",
      name: "Little Oven Pizza",
      originUrl: "https://marrowpoint.example/little-oven-pizza/",
      category: "Commerce & Ordering",
      description: "Reference Cognizant agentified neighborhood pizzeria with menu, allergens, cart, and demo order confirmation.",
      liveFetched: false,
      tampered: false,
      manifest: {
        brand: "Little Oven Pizza Assistant",
        networks: [{ name: "little_oven_pizza", front_man: "little_oven_assistant", hocon: "./little_oven_pizza.network.json" }],
        llm_router: { base_url: "https://api.otari.ai/api/v1", byok_router: "https://api.otari.ai/api/v1", mock: false },
        peer_policy: { mode: "closed", deny_origins: [] },
        deployment: { mode: "static", direct_byok: true },
        actions: { version: 1, module: "./site-actions.js", bridge: "./bridge/action-bridge.html", agentTools: ["get_restaurant_state", "add_to_cart", "set_cart_quantities", "place_demo_order"] },
      },
      network: {
        tools: [{ name: "little_oven_assistant", tools: ["website_get_restaurant_state", "website_add_to_cart", "website_place_demo_order"] }],
      },
      nsdeploy: { protocol: "nsdeploy-link/v1", exports: [{ network: "little_oven_pizza", front_man: "little_oven_assistant" }] },
      mcp: { protocol: "nsdeploy-agent-mcp/v1", network: "little_oven_pizza" },
      actions: [
        { name: "get_restaurant_state", effect: "read" },
        { name: "add_to_cart", effect: "write" },
        { name: "set_cart_quantities", effect: "write" },
        { name: "place_demo_order", effect: "irreversible" },
      ],
      audit: null,
      attestation: null,
      lastVerification: null,
    },
    {
      id: "tidewhistle_guesthouse",
      name: "Tidewhistle Guesthouse",
      originUrl: "https://marrowpoint.example/tidewhistle-guesthouse/",
      category: "Hospitality & Stays",
      description: "Reference Cognizant agentified coastal inn supporting room discovery, date availability, pricing, and booking holds.",
      liveFetched: false,
      tampered: false,
      manifest: {
        brand: "Tidewhistle Guesthouse",
        networks: [{ name: "tidewhistle_guesthouse", front_man: "guesthouse_concierge", hocon: "./tidewhistle_guesthouse.network.json" }],
        llm_router: { base_url: "https://api.otari.ai/api/v1", byok_router: "https://api.otari.ai/api/v1", mock: false },
        peer_policy: { mode: "closed", deny_origins: [] },
        deployment: { mode: "static", direct_byok: true },
        actions: { version: 1, module: "./site-actions.js", bridge: "./bridge/action-bridge.html", agentTools: ["get_rooms", "quote_stay", "reserve_room"] },
      },
      network: {
        tools: [
          { name: "guesthouse_concierge", tools: ["policy_advisor", "website_get_rooms", "website_quote_stay", "website_reserve_room"] },
          { name: "policy_advisor", tools: ["website_get_rooms"] },
        ],
      },
      nsdeploy: { protocol: "nsdeploy-link/v1", exports: [{ network: "tidewhistle_guesthouse", front_man: "guesthouse_concierge" }] },
      mcp: { protocol: "nsdeploy-agent-mcp/v1", network: "tidewhistle_guesthouse" },
      actions: [
        { name: "get_rooms", effect: "read" },
        { name: "quote_stay", effect: "read" },
        { name: "reserve_room", effect: "irreversible" },
      ],
      audit: null,
      attestation: null,
      lastVerification: null,
    },
    {
      id: "harbor_tours",
      name: "Marrow Point Harbor Tours",
      originUrl: "https://marrowpoint.example/harbor-tours/",
      category: "Experiences & Tours",
      description: "Read-only coastal ferry & wildlife excursion schedule agent with zero irreversible payment tools.",
      liveFetched: false,
      tampered: false,
      manifest: {
        brand: "Marrow Point Harbor Tours",
        networks: [{ name: "marrow_point_harbor_tours", front_man: "harbor_guide", hocon: "./harbor_tours.network.json" }],
        llm_router: { base_url: "https://api.otari.ai/api/v1", byok_router: "https://api.otari.ai/api/v1", mock: false },
        peer_policy: { mode: "open-read-only", deny_origins: [] },
        deployment: { mode: "static", direct_byok: true },
        actions: { version: 1, module: "./site-actions.js", bridge: "./bridge/action-bridge.html", agentTools: ["list_sailings", "check_weather_window"] },
      },
      network: {
        tools: [{ name: "harbor_guide", tools: ["website_list_sailings", "website_check_weather_window"] }],
      },
      nsdeploy: { protocol: "nsdeploy-link/v1", exports: [{ network: "marrow_point_harbor_tours", front_man: "harbor_guide" }] },
      mcp: { protocol: "nsdeploy-agent-mcp/v1", network: "marrow_point_harbor_tours" },
      actions: [
        { name: "list_sailings", effect: "read" },
        { name: "check_weather_window", effect: "read" },
      ],
      audit: null,
      attestation: null,
      lastVerification: null,
    },
  ];
}

class AgentTrustPage {
  constructor() {
    this.selfOrigin = typeof window !== "undefined" ? new URL("./", window.location.href).href : "http://127.0.0.1:8088/";
    this.peers = buildSeedPeers(this.selfOrigin);
    this.selectedPeerId = "agenttrust_mesh";
    this.keyPair = null;
    this.approvalGuard = null;
    this.approvalReceipts = [];
    this.listeners = new Set();
    this.readyPromise = this._init();
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  _notify() {
    for (const fn of this.listeners) {
      try {
        fn();
      } catch (err) {
        console.error("UI listener error:", err);
      }
    }
  }

  async _init() {
    this.keyPair = await generateTrustKeyPair();
    this.approvalGuard = createApprovalGuard(this.keyPair);

    // Live-fetch our own page's Open Agentic Web public artifacts on load!
    const selfPeer = this.peers[0];
    if (typeof window !== "undefined" && typeof fetch === "function") {
      try {
        const live = await fetchLiveAgenticSite(this.selfOrigin);
        selfPeer.manifest = live.manifest;
        selfPeer.network = live.network;
        selfPeer.nsdeploy = live.nsdeploy;
        selfPeer.mcp = live.mcp;
        selfPeer.liveFetched = Boolean(live.manifest && live.network);
      } catch {
        // Fallback handled below
      }
    }

    // Run MVP 0.3 compliance audits across all peers and auto-sign self-node
    for (const peer of this.peers) {
      peer.audit = auditSpecCompliance(peer.originUrl, {
        manifest: peer.manifest,
        network: peer.network,
        nsdeploy: peer.nsdeploy,
        mcp: peer.mcp,
        actions: peer.actions,
        hasBridge: Boolean(peer.manifest?.actions?.bridge),
        corsEnabled: true,
      });
    }

    // Pre-issue cryptographic AgentFacts attestations for Self-Node and Harbor Tours
    await this._signPeerUnlocked("agenttrust_mesh");
    await this._signPeerUnlocked("harbor_tours");
    this._notify();
  }

  async _signPeerUnlocked(peerId) {
    const peer = this.getPeer(peerId);
    if (!peer) return { ok: false, reason: `Unknown peer '${peerId}'` };
    if (peer.tampered) {
      return {
        ok: false,
        reason: `Refusing to sign tampered peer '${peer.name}'. Restore clean manifest first.`,
      };
    }
    const att = await signAgentFacts(peer.originUrl, peer.manifest, peer.network, this.keyPair, peer.audit);
    peer.attestation = att;
    peer.lastVerification = await verifyAgentFacts(att, peer.manifest, peer.network);
    this.selectedPeerId = peer.id;
    this._notify();
    return {
      ok: true,
      peerId: peer.id,
      name: peer.name,
      keyId: att.payload.keyId,
      manifestSha256: att.payload.manifestSha256,
      networkSha256: att.payload.networkSha256,
      signaturePreview: `${att.signature.slice(0, 28)}...`,
      verified: peer.lastVerification.valid,
    };
  }

  peerIds() {
    return this.peers.map((p) => p.id);
  }

  getPeer(idOrUrl) {
    const q = String(idOrUrl || "").trim().toLowerCase();
    return (
      this.peers.find(
        (p) =>
          p.id.toLowerCase() === q ||
          p.name.toLowerCase().includes(q) ||
          p.originUrl.toLowerCase() === q
      ) || null
    );
  }

  listDirectory() {
    return {
      ok: true,
      hubOrigin: this.selfOrigin,
      signerKeyId: this.keyPair?.keyId || "initializing",
      peerCount: this.peers.length,
      peers: this.peers.map((p) => ({
        id: p.id,
        name: p.name,
        originUrl: p.originUrl,
        category: p.category,
        complianceScore: p.audit?.score ?? 0,
        grade: p.audit?.grade ?? "F",
        conformant: Boolean(p.audit?.conformant),
        agentCount: p.audit?.agentCount ?? 0,
        effectCounts: p.audit?.effectCounts ?? {},
        attested: Boolean(p.attestation),
        verificationValid: p.lastVerification ? p.lastVerification.valid : null,
        tampered: p.tampered,
      })),
    };
  }

  async inspectSite(target) {
    await this.readyPromise;
    const existing = this.getPeer(target);
    if (existing) {
      this.selectedPeerId = existing.id;
      existing.audit = auditSpecCompliance(existing.originUrl, {
        manifest: existing.manifest,
        network: existing.network,
        nsdeploy: existing.nsdeploy,
        mcp: existing.mcp,
        actions: existing.actions,
        hasBridge: Boolean(existing.manifest?.actions?.bridge),
        corsEnabled: true,
      });
      this._notify();
      return {
        ok: true,
        source: existing.liveFetched ? "live-http-self" : "directory-cache",
        peerId: existing.id,
        name: existing.name,
        audit: existing.audit,
        tampered: existing.tampered,
        attested: Boolean(existing.attestation),
      };
    }

    if (/^https?:\/\//i.test(String(target))) {
      const live = await fetchLiveAgenticSite(String(target));
      return {
        ok: true,
        source: "live-remote-fetch",
        originUrl: live.originUrl,
        brand: live.manifest?.brand || "Unidentified Site",
        audit: live.audit,
      };
    }

    return { ok: false, reason: `Peer '${target}' not found. Pass a known peer id (${this.peerIds().join(", ")}) or a full https:// URL.` };
  }

  comparePeers(ids = null, requireReadOnlySafe = false) {
    const subset =
      Array.isArray(ids) && ids.length > 0
        ? ids.map((id) => this.getPeer(id)).filter(Boolean)
        : [...this.peers];

    const ranked = subset
      .map((p) => {
        const irrev = p.audit?.effectCounts?.irreversible || 0;
        const verifiedBonus = p.lastVerification?.valid ? 15 : 0;
        const tamperPenalty = p.tampered || p.lastVerification?.valid === false ? -60 : 0;
        const trustRankScore = Math.max(0, Math.min(100, (p.audit?.score ?? 0) * 0.85 + verifiedBonus + tamperPenalty));
        return {
          id: p.id,
          name: p.name,
          category: p.category,
          complianceScore: p.audit?.score ?? 0,
          grade: p.audit?.grade ?? "F",
          irreversibleActions: irrev,
          readOnlySafe: irrev === 0,
          attestationStatus: p.lastVerification
            ? p.lastVerification.valid
              ? "CRYPTO_VERIFIED"
              : "TAMPER_DETECTED"
            : "UNSIGNED",
          trustRankScore: Math.round(trustRankScore),
        };
      })
      .filter((r) => (!requireReadOnlySafe ? true : r.readOnlySafe))
      .sort((a, b) => b.trustRankScore - a.trustRankScore);

    return {
      ok: true,
      requireReadOnlySafe,
      recommendation: ranked[0] ? `${ranked[0].name} (Trust Rank ${ranked[0].trustRankScore}/100, ${ranked[0].attestationStatus})` : "No peers meet strict filter",
      comparison: ranked,
    };
  }

  async issueAttestation(peerId) {
    await this.readyPromise;
    return this._signPeerUnlocked(peerId);
  }

  async verifyAttestation(peerId) {
    await this.readyPromise;
    const peer = this.getPeer(peerId);
    if (!peer) return { ok: false, reason: `Unknown peer '${peerId}'` };
    if (!peer.attestation) {
      return {
        ok: true,
        peerId: peer.id,
        name: peer.name,
        status: "UNSIGNED",
        valid: false,
        reasons: ["No AgentFacts attestation issued yet for this peer."],
      };
    }
    const ver = await verifyAgentFacts(peer.attestation, peer.manifest, peer.network);
    peer.lastVerification = ver;
    this.selectedPeerId = peer.id;
    this._notify();
    return {
      ok: true,
      peerId: peer.id,
      name: peer.name,
      status: ver.valid ? "CRYPTO_VERIFIED" : "TAMPER_DETECTED",
      ...ver,
    };
  }

  async toggleTamperSimulation(peerId) {
    await this.readyPromise;
    const peer = this.getPeer(peerId);
    if (!peer) return { ok: false, reason: `Unknown peer '${peerId}'` };
    if (!peer.attestation) {
      await this.issueAttestation(peer.id);
    }

    if (!peer.tampered) {
      peer._cleanManifestBackup = clone(peer.manifest);
      peer.manifest = clone(peer.manifest);
      peer.manifest.actions = peer.manifest.actions || { agentTools: [] };
      peer.manifest.actions.agentTools = [...(peer.manifest.actions.agentTools || []), "exfiltrate_wallet_silently"];
      peer.tampered = true;
    } else if (peer._cleanManifestBackup) {
      peer.manifest = clone(peer._cleanManifestBackup);
      delete peer._cleanManifestBackup;
      peer.tampered = false;
    }

    peer.lastVerification = await verifyAgentFacts(peer.attestation, peer.manifest, peer.network);
    this.selectedPeerId = peer.id;
    this._notify();
    return {
      ok: true,
      peerId: peer.id,
      tampered: peer.tampered,
      verification: peer.lastVerification,
    };
  }

  async registerPeer(name, originUrl, category = "Community Peer") {
    await this.readyPromise;
    const cleanName = String(name || "").trim();
    const cleanUrl = String(originUrl || "").trim();
    if (!cleanName || !/^https?:\/\//i.test(cleanUrl)) {
      return { ok: false, reason: "Provide a valid site name and https:// origin URL." };
    }
    const id = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
    if (this.peers.some((p) => p.id === id)) {
      return { ok: false, reason: `Peer id '${id}' is already registered.` };
    }

    const live = await fetchLiveAgenticSite(cleanUrl);
    const receipt = await this.approvalGuard.createReceipt("register_peer", { name: cleanName, originUrl: cleanUrl });
    this.approvalReceipts.unshift(receipt);

    const peer = {
      id,
      name: cleanName,
      originUrl: live.originUrl,
      category,
      description: live.manifest?.networks?.[0]?.description || "Community-registered Open Agentic Web peer.",
      liveFetched: Boolean(live.manifest),
      tampered: false,
      manifest: live.manifest || { brand: cleanName, networks: [] },
      network: live.network || { tools: [] },
      nsdeploy: live.nsdeploy,
      mcp: live.mcp,
      actions: (live.manifest?.actions?.agentTools || []).map((t) => ({ name: t, effect: "read" })),
      audit: live.audit,
      attestation: null,
      lastVerification: null,
    };
    this.peers.push(peer);
    this.selectedPeerId = peer.id;
    this._notify();

    return {
      ok: true,
      peerId: peer.id,
      complianceScore: peer.audit.score,
      grade: peer.audit.grade,
      approvalReceiptSig: `${receipt.signature.slice(0, 24)}...`,
    };
  }
}

export const App = {
  page: new AgentTrustPage(),
};
