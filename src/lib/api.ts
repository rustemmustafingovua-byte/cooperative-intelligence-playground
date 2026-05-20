import type { Lifehack } from "../types";
import type { AppServerState } from "./apiTypes";
export type { AppServerState } from "./apiTypes";

import {
  getAppState,
  initLocalEngine,
  importSignedPatent as importLocalSignedPatent,
  moderateLifehack as modLocal,
  submitLifehack as submitLocal,
  tradeShares as tradeLocal,
  updateMetadata as metaLocal,
  upgradeLifehack as upgradeLocal,
} from "./localEngine";
import { isRemoteApiMode } from "./networkMode";

export type SignedPatentPayload = {
  patentData: Partial<Lifehack> & Pick<Lifehack, "title" | "description">;
  publicKey: string;
  signature: string;
  did?: string;
};

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers || {});
  if (init?.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(path, { ...init, headers });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;

  if (!res.ok) {
    const message =
      data?.error || data?.message || `${res.status} ${res.statusText}`;
    throw new Error(message);
  }

  return data as T;
}

function postJson<T>(path: string, body: unknown): Promise<T> {
  return requestJson<T>(path, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

/** Remote mode uses the shared internet backend; local mode uses IndexedDB. */
export function isOfflineMode(): boolean {
  return !isRemoteApiMode();
}

export async function fetchAppState(): Promise<AppServerState> {
  if (isRemoteApiMode()) return requestJson<AppServerState>("/api/state");
  await initLocalEngine();
  return getAppState();
}

export async function persistAppState(
  state: AppServerState,
): Promise<AppServerState> {
  // Kept for compatibility. Mutations should go through specific API methods.
  return state;
}

export async function tradeShares(
  hackId: string,
  type: "BUY" | "SELL",
  amount: number,
): Promise<AppServerState> {
  if (isRemoteApiMode())
    return postJson<AppServerState>("/api/trade", { hackId, type, amount });
  return tradeLocal(hackId, type, amount);
}

export async function submitLifehack(payload: {
  title: string;
  description: string;
  category: string;
  evaluations: unknown;
}): Promise<AppServerState> {
  if (isRemoteApiMode()) return postJson<AppServerState>("/api/hack", payload);
  return submitLocal(payload as Parameters<typeof submitLocal>[0]);
}

export async function importSignedPatent(
  payload: SignedPatentPayload,
): Promise<AppServerState> {
  if (isRemoteApiMode())
    return postJson<AppServerState>("/api/patent/import", payload);
  return importLocalSignedPatent(payload);
}

export async function upgradeLifehack(payload: {
  hackId: string;
  upgradedTitle: string;
  upgradedDescription: string;
  mutationScore: number;
  newPrice: number;
}): Promise<AppServerState> {
  if (isRemoteApiMode())
    return postJson<AppServerState>("/api/upgrade", payload);
  return upgradeLocal(payload);
}

export async function moderateLifehack(
  hackId: string,
  action: "approve" | "reject",
): Promise<AppServerState> {
  if (isRemoteApiMode())
    return postJson<AppServerState>("/api/moderate", { hackId, action });
  return modLocal(hackId, action);
}

export async function updateMetadata(patch: {
  balance?: number;
  reputation?: number;
  sparkBalance?: number;
}): Promise<AppServerState> {
  if (isRemoteApiMode())
    return postJson<AppServerState>("/api/state/update-metadata", patch);
  return metaLocal(patch);
}
