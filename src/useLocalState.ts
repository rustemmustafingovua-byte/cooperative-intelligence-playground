import { useState, useEffect, useCallback } from 'react';
import { AppState, saveState } from './localState';
import { Lifehack, Transaction } from './types';
import { fetchAppState, type AppServerState } from './lib/api';

/** App state loaded from autonomous IndexedDB engine (via local API). */
export function useLocalState(initialHacks: Lifehack[]) {
  const [state, setState] = useState<AppState>({
    lifehacks: initialHacks,
    balance: 1000.0,
    sparkBalance: 185,
    reputation: 42,
    walletAddress: '',
    web5Did: '',
    stakedIqc: 0,
    ethBalance: 1.45,
    transactions: [],
  });
  const [synced, setSynced] = useState(false);

  const applyServerState = useCallback((data: AppServerState) => {
    setState({
      lifehacks: data.lifehacks?.length ? data.lifehacks : initialHacks,
      balance: data.balance ?? 1000,
      sparkBalance: data.sparkBalance ?? 185,
      reputation: data.reputation ?? 42,
      walletAddress: data.walletAddress ?? '',
      web5Did: data.web5Did ?? '',
      stakedIqc: data.stakedIqc ?? 0,
      ethBalance: data.ethBalance ?? 1.45,
      transactions: data.transactions ?? [],
    });
    saveState({
      lifehacks: data.lifehacks,
      balance: data.balance,
      sparkBalance: data.sparkBalance,
      reputation: data.reputation,
      walletAddress: data.walletAddress,
      web5Did: data.web5Did,
      stakedIqc: data.stakedIqc,
      ethBalance: data.ethBalance,
      transactions: data.transactions,
    });
  }, [initialHacks]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await fetchAppState();
        if (!cancelled) {
          applyServerState(data);
          setSynced(true);
        }
      } catch (err) {
        console.warn("Could not sync from API, using defaults:", err);
        if (!cancelled) setSynced(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [applyServerState]);

  const updateState = useCallback((updater: (prev: AppState) => AppState) => {
    setState((prev) => {
      const next = updater(prev);
      saveState(next);
      return next;
    });
  }, []);

  const setFromServer = useCallback(
    (data: AppServerState) => {
      applyServerState(data);
    },
    [applyServerState]
  );

  const setBalance = (balance: number) => updateState((prev) => ({ ...prev, balance }));
  const setSparkBalance = (sparkBalance: number) => updateState((prev) => ({ ...prev, sparkBalance }));
  const setReputation = (reputation: number) => updateState((prev) => ({ ...prev, reputation }));
  const setWalletAddress = (walletAddress: string) => updateState((prev) => ({ ...prev, walletAddress }));
  const setWeb5Did = (web5Did: string) => updateState((prev) => ({ ...prev, web5Did }));
  const setStakedIqc = (stakedIqc: number) => updateState((prev) => ({ ...prev, stakedIqc }));
  const setEthBalance = (ethBalance: number) => updateState((prev) => ({ ...prev, ethBalance }));
  const setLifehacks = (lifehacks: Lifehack[]) => updateState((prev) => ({ ...prev, lifehacks }));
  const setTransactions = (transactions: Transaction[]) => updateState((prev) => ({ ...prev, transactions }));

  return {
    ...state,
    synced,
    setBalance,
    setSparkBalance,
    setReputation,
    setWalletAddress,
    setWeb5Did,
    setStakedIqc,
    setEthBalance,
    setLifehacks,
    setTransactions,
    updateState,
    setFromServer,
  };
}
