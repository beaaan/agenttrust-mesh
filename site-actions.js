/**
 * Registers AgentTrust Mesh's page operations with Cognizant's Open Agentic Web browser runtime.
 * `agent-manifest.json` loads this module via `"actions.module"`, exposing each registered
 * action as `website_<name>` to the 3-agent network AND remote cross-site callers via bridge/.
 */
import { App } from "./app.js";

class SiteActions {
  static registerActions(actions) {
    actions.register({
      name: "list_directory",
      description: "List all Open Agentic Web peers indexed in AgentTrust Mesh with MVP 0.3 compliance scores, safety effect counts, and cryptographic AgentFacts status.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.listDirectory(),
    });

    actions.register({
      name: "inspect_site",
      description: "Inspect a peer by ID (e.g. agenttrust_mesh, little_oven_pizza, tidewhistle_guesthouse, harbor_tours) or live-fetch any CORS-enabled public https:// URL to grade all 8 Open Agentic Web MVP 0.3 compliance checks.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["target"],
        properties: {
          target: { type: "string", description: "Peer ID or full https:// site URL." },
        },
      },
      execute: (args) => App.page.inspectSite(args.target),
    });

    actions.register({
      name: "compare_peers",
      description: "Compare indexed peers by MVP 0.3 compliance, cryptographic verification status, and irreversible action risk to recommend the safest peer for delegation.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          peer_ids: { type: "array", items: { type: "string" } },
          require_read_only_safe: { type: "boolean" },
        },
      },
      execute: (args) => App.page.comparePeers(args.peer_ids || null, Boolean(args.require_read_only_safe)),
    });

    actions.register({
      name: "issue_attestation",
      description: "Generate a real browser Web Crypto ECDSA P-256 + SHA-256 NANDA-compatible AgentFacts/v1 cryptographic attestation for a clean peer site.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["peer_id"],
        properties: {
          peer_id: { type: "string", description: "Peer ID from website_list_directory." },
        },
      },
      execute: (args) => App.page.issueAttestation(args.peer_id),
    });

    actions.register({
      name: "verify_attestation",
      description: "Cryptographically verify a peer's AgentFacts ECDSA P-256 signature and live manifest/network SHA-256 digests to detect silent tampering.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["peer_id"],
        properties: {
          peer_id: { type: "string", description: "Peer ID to verify." },
        },
      },
      execute: (args) => App.page.verifyAttestation(args.peer_id),
    });

    actions.register({
      name: "register_peer",
      description: "Register a newly discovered Open Agentic Web peer into the local AgentTrust Mesh directory (irreversible: requires explicit human confirmation receipt).",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["name", "origin_url"],
        properties: {
          name: { type: "string", description: "Human-readable site name." },
          origin_url: { type: "string", description: "Public https:// base URL of the Open Agentic Web site." },
          category: { type: "string", description: "Optional category label." },
        },
      },
      execute: (args) => App.page.registerPeer(args.name, args.origin_url, args.category || "Community Peer"),
    });
  }
}

export function registerActions(actions) {
  return SiteActions.registerActions(actions);
}
