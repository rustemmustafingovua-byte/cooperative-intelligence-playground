export type NetworkMode = "local" | "remote";

type ConfiguredMode = NetworkMode | "auto" | undefined;

function readConfiguredMode(): ConfiguredMode {
  const raw = import.meta.env.VITE_API_MODE?.toLowerCase();
  if (raw === "remote" || raw === "local" || raw === "auto") return raw;
  return undefined;
}

/**
 * Production online builds use the shared HTTP API. Local/static builds keep the
 * browser-only engine so the app still works on static hosting and offline.
 */
export function getNetworkMode(): NetworkMode {
  const configured = readConfiguredMode();
  if (configured === "remote") return "remote";
  if (configured === "local") return "local";

  // Safe default: Vite dev/static preview should remain autonomous unless the
  // build explicitly opts into the backend with VITE_API_MODE=remote.
  return "local";
}

export function shouldUseLocalApiRouter(): boolean {
  return getNetworkMode() === "local";
}

export function isRemoteApiMode(): boolean {
  return getNetworkMode() === "remote";
}
