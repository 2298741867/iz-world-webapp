import React, { useMemo, useState } from "react";
import {
  AttestationType,
  ContributionEntry,
  DEFAULT_REWARD_POLICY,
  GLOBAL_CONTRIBUTORS,
  INITIAL_ROUND_CONTRIBUTIONS,
  InfrastructureProvider,
  settleFederatedRound,
} from "../federatedRewardsEngine";

import { UTCWidget } from "./UTCWidget";

interface FederatedRewardsPanelProps {
  onAskGemini?: (prompt: string) => void;
}

export const FederatedRewardsPanel: React.FC<FederatedRewardsPanelProps> = ({ onAskGemini }) => {
  const [roundId, setRoundId] = useState<number>(1);
  const [contributions, setContributions] = useState<ContributionEntry[]>(INITIAL_ROUND_CONTRIBUTIONS);

  const [handle, setHandle] = useState<string>("");
  const [provider, setProvider] = useState<InfrastructureProvider>("DecentralizedNode");
  const [attestation, setAttestation] = useState<AttestationType>("TDX");
  const [steps, setSteps] = useState<number>(960);
  const [accuracyPct, setAccuracyPct] = useState<number>(93.5);
  const [privacy, setPrivacy] = useState<boolean>(true);
  const [zkValid, setZkValid] = useState<boolean>(true);

  const settlement = useMemo(
    () => settleFederatedRound(contributions, DEFAULT_REWARD_POLICY, roundId),
    [contributions, roundId]
  );

  const handleAddContribution = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanHandle = handle.trim() || `node-contributor-${contributions.length + 1}`;
    const bps = Math.max(1, Math.min(10000, Math.round(accuracyPct * 100)));
    const suffix = (contributions.length + 1).toString(16).padStart(4, "0").toUpperCase();
    const entry: ContributionEntry = {
      id: `node-${Date.now()}`,
      githubHandle: cleanHandle,
      wallet: `0x${suffix}...C0VE`,
      infrastructureProvider: provider,
      attestationType: attestation,
      trainingSteps: Math.max(1, Math.round(steps)),
      modelAccuracyBps: bps,
      isPrivacyPreserving: privacy,
      zkProofValid: zkValid,
      priorUtcBalance: 100,
    };
    setContributions((prev) => [...prev, entry]);
    setHandle("");
  };

  const handleReset = () => {
    setContributions(INITIAL_ROUND_CONTRIBUTIONS);
    setRoundId((r) => r + 1);
  };

  return (
    <>
      <div className="card covenant-hero">
        <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
          <div>
            <span className="pill emerald" style={{ marginBottom: 8, display: "inline-block" }}>
              FederatedRewardsV2 · Zero-Billing Spark / GitHub Pages Portal · Apache-2.0
            </span>
            <h2 style={{ fontSize: "1.35rem", margin: "6px 0" }}>
              Federated Learning Rewards v2 — ZK Verification &amp; Byzantine Slashing Simulator
            </h2>
            <p className="muted" style={{ margin: 0, maxWidth: 780 }}>
              Live interactive mirror of{" "}
              <code>contracts/FederatedRewardsV2.sol</code> (<code>Universal Trust Coin / UTC</code>). Runs 100% client-side on free Firebase Spark &amp; GitHub Pages hosting with zero GCP billing required.
            </p>
          </div>
          {onAskGemini && (
            <button
              type="button"
              className="primary"
              onClick={() =>
                onAskGemini(
                  `Analyze FederatedRewardsV2 Round #${settlement.roundId}: median accuracy ${(
                    settlement.medianAccuracyBps / 100
                  ).toFixed(2)}%, ±20% Byzantine bounds [${(settlement.lowerBoundBps / 100).toFixed(2)}%, ${(
                    settlement.upperBoundBps / 100
                  ).toFixed(2)}%], ${settlement.totalRewardsMintedUtc} UTC minted, ${settlement.totalSlashedUtc} UTC slashed across ${settlement.byzantineCount} Byzantine node(s).`
                )
              }
            >
              Ask Gemini about Round #{roundId}
            </button>
          )}
        </div>

        <div className="grid-4" style={{ marginTop: 14, marginBottom: 0 }}>
          <div className="stat-box">
            <div className="stat-label">Round Median &amp; ±20% Window</div>
            <div className="stat-value" style={{ color: "#38bdf8" }}>
              {(settlement.medianAccuracyBps / 100).toFixed(2)}%
            </div>
            <div className="stat-sub">
              Valid: {(settlement.lowerBoundBps / 100).toFixed(2)}% – {(settlement.upperBoundBps / 100).toFixed(2)}%
            </div>
          </div>

          <div className="stat-box">
            <div className="stat-label">Total UTC Minted</div>
            <div className="stat-value" style={{ color: "#34d399" }}>
              +{settlement.totalRewardsMintedUtc} UTC
            </div>
            <div className="stat-sub">
              Base {DEFAULT_REWARD_POLICY.baseRewardPerRound} · Acc +{DEFAULT_REWARD_POLICY.accuracyBonus} · DP +
              {DEFAULT_REWARD_POLICY.privacyBudgetBonus} · Early +{DEFAULT_REWARD_POLICY.earlyParticipationBonus}
            </div>
          </div>

          <div className="stat-box">
            <div className="stat-label">Byzantine Slashed</div>
            <div className="stat-value" style={{ color: settlement.totalSlashedUtc > 0 ? "#fda4af" : "#34d399" }}>
              -{settlement.totalSlashedUtc} UTC
            </div>
            <div className="stat-sub">
              {settlement.byzantineCount} adversarial node(s) detected
            </div>
          </div>

          <div className="stat-box">
            <div className="stat-label">Top-25% Early Cutoff</div>
            <div className="stat-value" style={{ color: "#fde68a" }}>
              Top {settlement.earlyCutoff}
            </div>
            <div className="stat-sub">
              {settlement.verifiedInputCount} ZK-verified of {contributions.length} submitted
            </div>
          </div>
        </div>
      </div>

      <UTCWidget />

      <div className="card">
        <h2>Submit Federated Contribution (Round #{roundId})</h2>
        <form className="controls" onSubmit={handleAddContribution}>
          <label className="field" style={{ minWidth: 160 }}>
            GitHub Handle / Node ID
            <input
              type="text"
              placeholder="e.g. edge-node-09"
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
            />
          </label>
          <label className="field">
            Cloud / Mesh Provider
            <select value={provider} onChange={(e) => setProvider(e.target.value as InfrastructureProvider)}>
              <option value="DecentralizedNode">DecentralizedNode</option>
              <option value="GCP">GCP</option>
              <option value="AWS">AWS</option>
              <option value="Azure">Azure</option>
            </select>
          </label>
          <label className="field">
            TEE Attestation
            <select value={attestation} onChange={(e) => setAttestation(e.target.value as AttestationType)}>
              <option value="TDX">Intel TDX</option>
              <option value="SEV-SNP">AMD SEV-SNP</option>
              <option value="SGX">Intel SGX</option>
              <option value="SoftwareAttestation">SoftwareAttestation</option>
            </select>
          </label>
          <label className="field" style={{ width: 110 }}>
            Training Steps
            <input
              type="number"
              min={1}
              max={100000}
              value={steps}
              onChange={(e) => setSteps(Number(e.target.value) || 1)}
            />
          </label>
          <label className="field" style={{ width: 120 }}>
            Accuracy (%)
            <input
              type="number"
              min={0.01}
              max={100}
              step="0.01"
              value={accuracyPct}
              onChange={(e) => setAccuracyPct(Number(e.target.value) || 0)}
            />
          </label>
          <label className="field" style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingBottom: 8 }}>
            <input type="checkbox" checked={privacy} onChange={(e) => setPrivacy(e.target.checked)} />
            Differential Privacy
          </label>
          <label className="field" style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingBottom: 8 }}>
            <input type="checkbox" checked={zkValid} onChange={(e) => setZkValid(e.target.checked)} />
            Valid ZK Proof
          </label>
          <button type="submit" className="primary">
            Submit &amp; Settle
          </button>
          <button type="button" className="secondary" onClick={handleReset}>
            New Round / Reset
          </button>
        </form>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Participant</th>
                <th>Infra / TEE</th>
                <th>Steps</th>
                <th>Accuracy</th>
                <th>Status</th>
                <th>UTC Delta</th>
                <th>Breakdown</th>
              </tr>
            </thead>
            <tbody>
              {settlement.entries.map((entry) => (
                <tr key={entry.id}>
                  <td>
                    <strong>{entry.githubHandle}</strong>
                    <div className="muted" style={{ fontSize: "0.75rem", fontFamily: "ui-monospace, monospace" }}>
                      {entry.wallet}
                    </div>
                  </td>
                  <td>
                    {entry.infrastructureProvider} · <code>{entry.attestationType}</code>
                  </td>
                  <td>{entry.trainingSteps.toLocaleString()}</td>
                  <td>{(entry.modelAccuracyBps / 100).toFixed(2)}%</td>
                  <td
                    style={{
                      fontWeight: 600,
                      color:
                        entry.status === "REWARDED"
                          ? "#34d399"
                          : entry.status === "SLASHED_BYZANTINE"
                            ? "#fda4af"
                            : "#fde68a",
                    }}
                  >
                    {entry.status}
                  </td>
                  <td
                    style={{
                      fontWeight: 700,
                      color:
                        entry.rewardUtc > 0 ? "#34d399" : entry.slashedUtc > 0 ? "#fda4af" : "#93a3c2",
                    }}
                  >
                    {entry.rewardUtc > 0
                      ? `+${entry.rewardUtc} UTC`
                      : entry.slashedUtc > 0
                        ? `-${entry.slashedUtc} UTC`
                        : "0 UTC"}
                  </td>
                  <td style={{ fontSize: "0.8rem" }}>{entry.bonuses.join(" · ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h2>On-Chain Apache-2.0 Global Contributors Registry</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          Attribution ledger registered in <code>FederatedRewardsV2._registerCoreContributors()</code> — honoring human, AI, academic, cryptographic, and community stewards.
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Contributor</th>
                <th>Organization</th>
                <th>Category</th>
                <th>Contribution</th>
              </tr>
            </thead>
            <tbody>
              {GLOBAL_CONTRIBUTORS.map((c) => (
                <tr key={c.name}>
                  <td>
                    {c.url ? (
                      <a href={c.url} target="_blank" rel="noopener noreferrer" style={{ color: "#38bdf8", fontWeight: 600 }}>
                        {c.name}
                      </a>
                    ) : (
                      <strong>{c.name}</strong>
                    )}
                  </td>
                  <td>{c.organization}</td>
                  <td>
                    <span className="pill">{c.category}</span>
                  </td>
                  <td className="muted">{c.contribution}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};
