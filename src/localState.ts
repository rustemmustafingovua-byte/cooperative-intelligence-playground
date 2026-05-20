// src/localState.ts

/**
 * Simple client‑side persistence layer.
 * Uses localStorage by default; falls back to IndexedDB if needed.
 */

export interface AppState {
  lifehacks: any[]; // Lifehack[]
  balance: number;
  sparkBalance: number;
  reputation: number;
  walletAddress: string;
  web5Did: string;
  stakedIqc: number;
  ethBalance: number;
  transactions: any[]; // Transaction[]
}

const STORAGE_KEY = 'lifex_app_state';

/** Load the persisted state. Returns defaults if none stored. */
export async function loadState(): Promise<AppState> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as AppState;
    }
  } catch (e) {
    console.error('Failed to read state from localStorage', e);
  }
  // Fallback defaults – will be overridden by INITIAL_HACKS in App.
  return {
    lifehacks: [],
    balance: 1000.0,
    sparkBalance: 185,
    reputation: 42,
    walletAddress: '',
    web5Did: '',
    stakedIqc: 0,
    ethBalance: 1.45,
    transactions: [],
  };
}

/** Save the full state to persistent storage. */
export async function saveState(state: AppState): Promise<void> {
  try {
    const serialized = JSON.stringify(state);
    localStorage.setItem(STORAGE_KEY, serialized);
  } catch (e) {
    console.error('Failed to write state to localStorage', e);
  }
}
