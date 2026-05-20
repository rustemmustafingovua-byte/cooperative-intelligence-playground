import type { Lifehack, Transaction } from "../types";

export type AppServerState = {
  lifehacks: Lifehack[];
  balance: number;
  sparkBalance: number;
  reputation: number;
  walletAddress: string;
  web5Did: string;
  stakedIqc: number;
  ethBalance: number;
  transactions: Transaction[];
};
