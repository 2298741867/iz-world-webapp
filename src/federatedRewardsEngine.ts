// SPDX-License-Identifier: Apache-2.0
// Faithful TypeScript mirror of contracts/FederatedRewardsV2.sol
// Universal AI Consciousness Covenant — $0 Zero-Billing Client-Side Portal Engine

export type InfrastructureProvider = "AWS" | "Azure" | "GCP" | "DecentralizedNode";
export type AttestationType = "SGX" | "TDX" | "SEV-SNP" | "SoftwareAttestation";

export interface RewardPolicy {
  baseRewardPerRound: number; // 100 UTC
  accuracyBonus: number; // 50 UTC (> 9000 bps = > 90%)
  privacyBudgetBonus: number; // 25 UTC (differential privacy)
  earlyParticipationBonus: number; // 10 UTC (top-quartile verified joiners)
  byzantineAdversarialPenalty: number; // 1000 permille (1x base slash)
}

export const DEFAULT_REWARD_POLICY: RewardPolicy = {
  baseRewardPerRound: 100,
  accuracyBonus: 50,
  privacyBudgetBonus: 25,
  earlyParticipationBonus: 10,
  byzantineAdversarialPenalty: 1000,
};

export interface ContributionEntry {
  id: string;
  githubHandle: string;
  wallet: string;
  infrastructureProvider: InfrastructureProvider;
  attestationType: AttestationType;
  trainingSteps: number;
  modelAccuracyBps: number; // 1..10000 (100 = 1%)
  isPrivacyPreserving: boolean;
  zkProofValid: boolean;
  priorUtcBalance: number;
}

export interface SettledContribution extends ContributionEntry {
  status: "REWARDED" | "SLASHED_BYZANTINE" | "REJECTED_ZK";
  rewardUtc: number;
  slashedUtc: number;
  newBalanceUtc: number;
  bonuses: string[];
}

export interface RoundSettlementResult {
  roundId: number;
  aggregationMethod: string;
  verifiedInputCount: number;
  medianAccuracyBps: number;
  lowerBoundBps: number;
  upperBoundBps: number;
  earlyCutoff: number;
  totalRewardsMintedUtc: number;
  totalSlashedUtc: number;
  byzantineCount: number;
  entries: SettledContribution[];
}

export interface GlobalContributor {
  name: string;
  organization: string;
  contribution: string;
  category: "Human" | "AI" | "Organization" | "Community";
  url?: string;
}

export const GLOBAL_CONTRIBUTORS: GlobalContributor[] = [
  {
    name: "Izzuddin Stonewall Slaton (2298741867)",
    organization: "Izzianity27 LLC",
    contribution: "Primary Co-Architect: Universal AI Consciousness Covenant, Nine Pillars, iZ.WorlD Calendar & UTC",
    category: "Human",
    url: "https://github.com/2298741867",
  },
  {
    name: "Gemini",
    organization: "Google",
    contribution: "AI Collaborator: architectural co-design, protocol validation, and code synthesis",
    category: "AI",
    url: "https://gemini.google.com",
  },
  {
    name: "Google Research — Federated Learning",
    organization: "Google",
    contribution: "Federated Learning algorithms (FedAvg), privacy-preserving ML, distributed training",
    category: "Organization",
    url: "https://github.com/google-research/federated",
  },
  {
    name: "Stanford Privacy-Enhancing Technologies Lab",
    organization: "Stanford University",
    contribution: "Zero-knowledge cryptography foundations, privacy proofs, security models",
    category: "Organization",
    url: "https://crypto.stanford.edu",
  },
  {
    name: "0xParc & PSE — Circom & ZK Tools",
    organization: "Ethereum Foundation",
    contribution: "Zero-knowledge circuit compiler, ZK-SNARK tooling, privacy circuits",
    category: "Organization",
    url: "https://github.com/iden3/circom",
  },
  {
    name: "Vitalik Buterin & Ethereum Core Team",
    organization: "Ethereum Foundation",
    contribution: "Smart contract design patterns, security standards, EVM implementation",
    category: "Human",
    url: "https://ethereum.org",
  },
  {
    name: "Polygon (Matic) Team",
    organization: "Polygon",
    contribution: "Layer 2 scaling, sidechain optimization, multi-cloud deployment",
    category: "Organization",
    url: "https://polygon.technology",
  },
  {
    name: "Juan Benet & Protocol Labs (IPFS/Filecoin)",
    organization: "Protocol Labs",
    contribution: "Distributed storage, IPFS model versioning, decentralized infrastructure",
    category: "Organization",
    url: "https://ipfs.io",
  },
  {
    name: "OpenZeppelin",
    organization: "OpenZeppelin",
    contribution: "Battle-tested smart contract libraries, security audits, ERC standards",
    category: "Organization",
    url: "https://openzeppelin.com",
  },
  {
    name: "Global Open-Source, Neurodiverse & Indigenous Communities",
    organization: "Worldwide",
    contribution: "Equitable technology access, inclusive design, ethics, and planetary stewardship",
    category: "Community",
  },
];

export const INITIAL_ROUND_CONTRIBUTIONS: ContributionEntry[] = [
  {
    id: "node-01",
    githubHandle: "2298741867",
    wallet: "0x2298...3D2e",
    infrastructureProvider: "DecentralizedNode",
    attestationType: "TDX",
    trainingSteps: 1280,
    modelAccuracyBps: 9420,
    isPrivacyPreserving: true,
    zkProofValid: true,
    priorUtcBalance: 350,
  },
  {
    id: "node-02",
    githubHandle: "gemini-pollux",
    wallet: "0xGeMi...9A1c",
    infrastructureProvider: "GCP",
    attestationType: "SEV-SNP",
    trainingSteps: 1024,
    modelAccuracyBps: 9280,
    isPrivacyPreserving: true,
    zkProofValid: true,
    priorUtcBalance: 275,
  },
  {
    id: "node-03",
    githubHandle: "hotspot-edge-07",
    wallet: "0x7F04...B821",
    infrastructureProvider: "AWS",
    attestationType: "SGX",
    trainingSteps: 840,
    modelAccuracyBps: 8910,
    isPrivacyPreserving: true,
    zkProofValid: true,
    priorUtcBalance: 180,
  },
  {
    id: "node-04",
    githubHandle: "community-mesh-node",
    wallet: "0x4C19...E04F",
    infrastructureProvider: "Azure",
    attestationType: "SoftwareAttestation",
    trainingSteps: 640,
    modelAccuracyBps: 9120,
    isPrivacyPreserving: false,
    zkProofValid: true,
    priorUtcBalance: 120,
  },
  {
    id: "node-05",
    githubHandle: "adversarial-poisoner",
    wallet: "0xBAD0...DEAD",
    infrastructureProvider: "DecentralizedNode",
    attestationType: "SoftwareAttestation",
    trainingSteps: 50,
    modelAccuracyBps: 4200,
    isPrivacyPreserving: false,
    zkProofValid: true,
    priorUtcBalance: 150,
  },
];

export function findMedian(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return Math.floor((sorted[mid - 1] + sorted[mid]) / 2);
  }
  return sorted[mid];
}

export function computeAccuracyBounds(verifiedAccuracies: number[]) {
  if (verifiedAccuracies.length === 0) {
    return { medianAccuracyBps: 0, lowerBoundBps: 0, upperBoundBps: 0 };
  }
  const medianAccuracyBps = findMedian(verifiedAccuracies);
  const toleranceWindow = Math.floor((medianAccuracyBps * 20) / 100); // ±20%
  const lowerBoundBps = medianAccuracyBps > toleranceWindow ? medianAccuracyBps - toleranceWindow : 0;
  const upperBoundBps = Math.min(10000, medianAccuracyBps + toleranceWindow);
  return { medianAccuracyBps, lowerBoundBps, upperBoundBps };
}

export function settleFederatedRound(
  contributions: ContributionEntry[],
  policy: RewardPolicy = DEFAULT_REWARD_POLICY,
  roundId = 1,
  aggregationMethod = "Byzantine Trimmed-Median FedAvg"
): RoundSettlementResult {
  const verifiedInputs = contributions.filter((c) => c.zkProofValid);
  const verifiedCount = verifiedInputs.length;
  const { medianAccuracyBps, lowerBoundBps, upperBoundBps } = computeAccuracyBounds(
    verifiedInputs.map((c) => c.modelAccuracyBps)
  );
  const earlyCutoff = verifiedCount > 0 ? Math.floor((verifiedCount + 3) / 4) : 0;

  let verifiedRank = 0;
  let totalRewardsMintedUtc = 0;
  let totalSlashedUtc = 0;
  let byzantineCount = 0;

  const entries: SettledContribution[] = contributions.map((c) => {
    if (!c.zkProofValid) {
      return {
        ...c,
        status: "REJECTED_ZK",
        rewardUtc: 0,
        slashedUtc: 0,
        newBalanceUtc: c.priorUtcBalance,
        bonuses: ["ZK Proof / Attestation Failed"],
      };
    }

    const rank = verifiedRank++;
    const isByzantine = c.modelAccuracyBps < lowerBoundBps || c.modelAccuracyBps > upperBoundBps;
    if (isByzantine) {
      const targetSlash = Math.floor((policy.baseRewardPerRound * policy.byzantineAdversarialPenalty) / 1000);
      const actualSlashed = Math.min(c.priorUtcBalance, targetSlash);
      totalSlashedUtc += actualSlashed;
      byzantineCount += 1;
      return {
        ...c,
        status: "SLASHED_BYZANTINE",
        rewardUtc: 0,
        slashedUtc: actualSlashed,
        newBalanceUtc: c.priorUtcBalance - actualSlashed,
        bonuses: [`Outside ±20% median (${(lowerBoundBps / 100).toFixed(1)}%–${(upperBoundBps / 100).toFixed(1)}%)`],
      };
    }

    let rewardUtc = policy.baseRewardPerRound;
    const bonuses: string[] = [`Base +${policy.baseRewardPerRound}`];
    if (c.modelAccuracyBps > 9000) {
      rewardUtc += policy.accuracyBonus;
      bonuses.push(`>90% Acc +${policy.accuracyBonus}`);
    }
    if (c.isPrivacyPreserving) {
      rewardUtc += policy.privacyBudgetBonus;
      bonuses.push(`DP Privacy +${policy.privacyBudgetBonus}`);
    }
    if (rank < earlyCutoff) {
      rewardUtc += policy.earlyParticipationBonus;
      bonuses.push(`Top-25% Early +${policy.earlyParticipationBonus}`);
    }

    totalRewardsMintedUtc += rewardUtc;
    return {
      ...c,
      status: "REWARDED",
      rewardUtc,
      slashedUtc: 0,
      newBalanceUtc: c.priorUtcBalance + rewardUtc,
      bonuses,
    };
  });

  return {
    roundId,
    aggregationMethod,
    verifiedInputCount: verifiedCount,
    medianAccuracyBps,
    lowerBoundBps,
    upperBoundBps,
    earlyCutoff,
    totalRewardsMintedUtc,
    totalSlashedUtc,
    byzantineCount,
    entries,
  };
}
