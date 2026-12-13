import { describe, expect, it } from "vitest";
import {
  DEFAULT_REWARD_POLICY,
  INITIAL_ROUND_CONTRIBUTIONS,
  computeAccuracyBounds,
  findMedian,
  settleFederatedRound,
} from "../src/federatedRewardsEngine";

describe("FederatedRewardsV2 engine", () => {
  it("computes median and ±20% Byzantine bounds accurately", () => {
    expect(findMedian([8910, 9120, 9280, 9420, 4200])).toBe(9120);
    const bounds = computeAccuracyBounds([8910, 9120, 9280, 9420, 4200]);
    expect(bounds.medianAccuracyBps).toBe(9120);
    expect(bounds.lowerBoundBps).toBe(7296);
    expect(bounds.upperBoundBps).toBe(10000);
  });

  it("mints base + accuracy + privacy + early bonuses and slashes Byzantine outliers", () => {
    const res = settleFederatedRound(INITIAL_ROUND_CONTRIBUTIONS, DEFAULT_REWARD_POLICY, 1);
    expect(res.byzantineCount).toBe(1);
    expect(res.totalSlashedUtc).toBe(100);
    expect(res.earlyCutoff).toBe(2); // ceil(5 / 4)

    // node-01: 94.2% (>90%), DP, rank 0 (<2) => 100 + 50 + 25 + 10 = 185 UTC
    expect(res.entries[0].status).toBe("REWARDED");
    expect(res.entries[0].rewardUtc).toBe(185);

    // node-05: 42% (< 72.96%) => SLASHED_BYZANTINE (-100 UTC)
    expect(res.entries[4].status).toBe("SLASHED_BYZANTINE");
    expect(res.entries[4].slashedUtc).toBe(100);
    expect(res.entries[4].newBalanceUtc).toBe(50);
  });

  it("rejects contributions with invalid ZK proofs without slashing or minting", () => {
    const res = settleFederatedRound([
      {
        ...INITIAL_ROUND_CONTRIBUTIONS[0],
        zkProofValid: false,
      },
    ]);
    expect(res.entries[0].status).toBe("REJECTED_ZK");
    expect(res.entries[0].rewardUtc).toBe(0);
    expect(res.entries[0].slashedUtc).toBe(0);
    expect(res.totalRewardsMintedUtc).toBe(0);
  });
});
