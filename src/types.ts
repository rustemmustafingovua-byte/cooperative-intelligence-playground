export interface AgentRating {
  score: number;
  critique: string;
  pro: string;
  con: string;
}

export interface LifehackEvaluations {
  tech_wizard: AgentRating;
  eco_optimist: AgentRating;
  budget_master: AgentRating;
  time_saver: AgentRating;
  summary: string;
}

export interface PricePoint {
  time: string;
  price: number;
}

export interface Lifehack {
  id: string;
  title: string;
  description: string;
  category: string;
  author: string;
  score: number;
  ticker: number;
  volume: number;
  sharesOwned: number;
  priceHistory: PricePoint[];
  evaluations: LifehackEvaluations;
  version: number;
  createdAt: string;
  // Advanced metrics
  vn: number; // quantity of verified successes (V_n)
  sf: number; // safety factor (S_f, 0.0 to 1.0)
  dc: number; // difficulty coefficient (D_c, 1.0 to 3.0)
  fe: number; // traffic diversion by forks coefficient (F_e)
  ravg: number; // average weighted score (R_avg, 1 to 10)
  forkOf?: string; // parent hack ID if it's a fork
  signature?: string; // ECDSA signature of the patent data
  publicKey?: string; // PEM public key of the signing author
  moderationStatus?: "pending" | "approved" | "rejected";
}

export interface Transaction {
  id: string;
  hackId: string;
  hackTitle: string;
  type: "BUY" | "SELL" | "SWAP";
  amount: number;
  pricePerShare: number;
  cost: number;
  timestamp: string;
  trader?: string;
}

export interface AgentInfo {
  id: string;
  name: string;
  title: string;
  avatar: string;
  scoreWeight: string;
  description: string;
  color: string;
  iconName: string;
}
