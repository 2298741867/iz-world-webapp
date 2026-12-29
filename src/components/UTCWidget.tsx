import React, { useEffect, useState } from "react";

export const UTC_CONTRACT = "0x3Cd6536D0aa3757429C6d825804140F364a15164";
export const UTC_TREASURY_WALLET = "0xBd572EA949c281996629Bf9E2Cfb9ff659814306";
export const UTC_RPC_URL = "https://rpc-amoy.polygon.technology";
const JOIN_STORAGE_KEY = "utc_joined_50";

export function safeNumber(v: unknown, fallback = 0): number {
  const n = typeof v === "bigint" ? Number(v) : Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export function formatUtcWholeBalance(hexResult: string): number {
  if (!hexResult || hexResult === "0x") throw new Error("Empty RPC result");
  const raw = BigInt(hexResult);
  return safeNumber(raw / 10n ** 18n, 0);
}

function readJoinedFlag(): boolean {
  try {
    return typeof window !== "undefined" && window.localStorage.getItem(JOIN_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function writeJoinedFlag(): void {
  try {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(JOIN_STORAGE_KEY, "1");
    }
  } catch {
    // Ignore storage errors in restricted or private browsing contexts.
  }
}

export function UTCWidget() {
  const [balance, setBalance] = useState<number>(0);
  const [status, setStatus] = useState<"loading" | "live" | "offline">("loading");
  const [joined, setJoined] = useState<boolean>(readJoinedFlag);
  const [joinMsg, setJoinMsg] = useState<string>("");

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function loadBalance() {
      try {
        // balanceOf(address) = 0x70a08231 + padded address
        const data =
          "0x70a08231" + UTC_TREASURY_WALLET.toLowerCase().replace("0x", "").padStart(64, "0");

        const res = await fetch(UTC_RPC_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            jsonrpc: "2.0",
            id: 1,
            method: "eth_call",
            params: [{ to: UTC_CONTRACT, data }, "latest"],
          }),
          signal: controller.signal,
        });

        if (!res.ok) throw new Error(`RPC HTTP ${res.status}`);

        const json = (await res.json()) as { result?: string };
        const whole = formatUtcWholeBalance(json?.result ?? "");

        if (active) {
          setBalance(whole);
          setStatus("live");
        }
      } catch (err) {
        if (!active || (err instanceof DOMException && err.name === "AbortError")) return;
        // Keep last good balance. Never set NaN, never unmount.
        setBalance((prev) => safeNumber(prev, 0));
        setStatus("offline");
      }
    }

    loadBalance();
    const timer = setInterval(loadBalance, 30000);
    return () => {
      active = false;
      controller.abort();
      clearInterval(timer);
    };
  }, []);

  function onJoin(e: React.MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();
    writeJoinedFlag();
    setJoined(true);
    setJoinMsg("You're in. Your first 50 UTC claim is saved locally — widget stays live.");
  }

  const displayBalance = safeNumber(balance, 0).toLocaleString();

  return (
    <section className="card" aria-label="UTC Federated Futures treasury widget">
      <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
        <div>
          <span className={`pill ${status === "live" ? "emerald" : ""}`}>
            {status === "live"
              ? "Live on Polygon Amoy"
              : status === "loading"
                ? "Loading Polygon Amoy RPC..."
                : "RPC offline — showing last good balance"}
          </span>
          <h2 style={{ margin: "8px 0 4px" }}>UTC — Federated Futures Treasury</h2>
          <p className="muted" style={{ margin: 0 }}>
            Live on-chain balance for <code>{UTC_CONTRACT}</code>:{" "}
            <strong style={{ color: "#34d399" }}>{displayBalance} UTC</strong>
          </p>
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <button
            type="button"
            className="primary"
            onClick={onJoin}
            disabled={joined}
          >
            {joined ? "Joined — 50 UTC Queued" : "Join Federated Futures — Earn 50 UTC"}
          </button>
          <a
            className="secondary"
            href="https://portal.izzianity27.org"
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
          >
            Portal
          </a>
          <a
            className="secondary"
            href="https://izzianity27.org/donate"
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
          >
            Donate
          </a>
        </div>
      </div>

      {joinMsg && (
        <p className="muted" style={{ marginTop: 10, marginBottom: 0 }}>
          {joinMsg}
        </p>
      )}
    </section>
  );
}

export default UTCWidget;
