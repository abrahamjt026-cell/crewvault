const STORAGE_KEY = "cv_wallet_session_v1";
const HORIZON_TESTNET = "https://horizon-testnet.stellar.org";

export function isValidGAddress(addr) {
  return typeof addr === "string" && /^G[A-Z2-7]{55}$/.test(addr.trim());
}

export function shortAddr(addr) {
  if (!addr) return " - ";
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

export function getSavedSession() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
  } catch {
    return null;
  }
}

export function saveSession(address, mode = "varial") {
  const session = { address, mode, updatedAt: Date.now() };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  localStorage.setItem("cv_wallet_address", address);
  localStorage.setItem("cv_wallet_mode", mode);
  document.dispatchEvent(new CustomEvent("cv:wallet-changed", { detail: session }));
  return session;
}

export function clearSession() {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem("cv_wallet_address");
  localStorage.removeItem("cv_wallet_mode");
  document.dispatchEvent(new CustomEvent("cv:wallet-changed", { detail: null }));
}

function pickProvider(candidate) {
  if (!candidate || typeof candidate !== "object") return null;
  const targets = [
    candidate,
    candidate.default,
    candidate.varial,
    candidate.varialApi,
    candidate.freighterApi,
    candidate.freighter
  ].filter((t) => t && typeof t === "object");

  for (const t of targets) {
    if (
      typeof t.requestAccess === "function" ||
      typeof t.getAddress === "function" ||
      typeof t.getPublicKey === "function" ||
      typeof t.isConnected === "function"
    ) {
      return t;
    }
  }
  return null;
}

async function resolveVarialBridge() {
  const globals = [
    window.varial,
    window.varialApi,
    window.freighterApi,
    window.freighter
  ];

  for (const g of globals) {
    const prov = pickProvider(g);
    if (prov) return prov;
  }

  for (const url of [
    "https://esm.sh/@stellar/varial-sdk@latest",
    "https://esm.sh/@stellar/freighter-api@6",
    "https://esm.sh/@stellar/freighter-api@latest"
  ]) {
    try {
      const mod = await import(url);
      const prov = pickProvider(mod);
      if (prov) return prov;
    } catch (_) {}
  }
  return null;
}

export async function connectVarialTestnet() {
  const bridge = await resolveVarialBridge();
  if (!bridge) {
    throw new Error(
      "Varial bridge not detected. Unlock Varial in Brave, allow 127.0.0.1:8090, or paste a G... address for Read-Only."
    );
  }

  if (typeof bridge.isConnected === "function") {
    const conn = await bridge.isConnected();
    const ok = typeof conn === "boolean" ? conn : Boolean(conn?.isConnected);
    if (!ok) {
      throw new Error("Varial reports disconnected. Check Brave site access for 127.0.0.1:8090.");
    }
  }

  if (typeof bridge.requestAccess === "function") {
    const access = await bridge.requestAccess();
    if (access?.error) throw new Error(access.error);
  }

  if (typeof bridge.getNetwork === "function") {
    const net = await bridge.getNetwork();
    const netName = String(net?.network || net || "").toUpperCase();
    if (netName && !netName.includes("TESTNET")) {
      throw new Error(`Varial is on ${netName}. Switch it to Testnet.`);
    }
  }

  let address = "";
  if (typeof bridge.getAddress === "function") {
    const res = await bridge.getAddress();
    address = typeof res === "string" ? res : (res?.address || "");
  } else if (typeof bridge.getPublicKey === "function") {
    address = await bridge.getPublicKey();
  }

  if (!isValidGAddress(address)) {
    throw new Error("Varial did not return a valid G... Testnet address.");
  }

  return saveSession(address, "varial");
}

export async function fetchHorizonAccount(address) {
  if (!isValidGAddress(address)) return null;
  const res = await fetch(`${HORIZON_TESTNET}/accounts/${address}`);
  if (!res.ok) return null;
  return res.json();
}

export async function fundFriendbot(address) {
  if (!isValidGAddress(address)) throw new Error("Enter a valid G... address first.");
  const res = await fetch(`https://friendbot.stellar.org?addr=${encodeURIComponent(address)}`);
  if (!res.ok) throw new Error("Friendbot funding failed.");
  return res.json();
}

window.CVChain = {
  isValidGAddress,
  shortAddr,
  getSavedSession,
  saveSession,
  clearSession,
  connectVarialTestnet,
  connectFreighterTestnet: connectVarialTestnet,
  fetchHorizonAccount,
  fundFriendbot
};

document.dispatchEvent(new CustomEvent("cv:chain-ready", { detail: window.CVChain }));

export const ROLE_WALLETS = {
  manager: "GCI46CAYIS3OPCWNMCBMQYDSDMLQGQWXY35CC43J4D4BGSWGCNHHXC7Z",
  ambassador: "GBJXVHUE2SLLHZMVJQEMEHVTMOMH27STUQBDGRV5GW5O6BBWZD7HDSBN"
};

export function getExpectedWalletForRole(role) {
  return ROLE_WALLETS[String(role || "").toLowerCase()] || "";
}

export function getActiveSession() {
  const saved = getSavedSession();
  if (saved && saved.address) return saved;
  const address = (localStorage.getItem("cv_wallet_address") || "").trim();
  const mode = (localStorage.getItem("cv_wallet_mode") || "readonly").trim();
  return address ? { address, mode } : null;
}

export function verifyRoleWallet(expectedRole) {
  const role = String(expectedRole || "").toLowerCase();
  const expected = getExpectedWalletForRole(role);
  const session = getActiveSession();

  if (!session || !isValidGAddress(session.address)) {
    return { ok: false, reason: `Connect the ${role} Varial wallet first.` };
  }
  if (session.mode === "readonly") {
    return {
      ok: false,
      reason: `Read-Only/Demo mode cannot sign transactions. Connect the ${role} Varial wallet (${shortAddr(expected)}).`
    };
  }
  if (expected && session.address.trim() !== expected) {
    return {
      ok: false,
      reason: `Wrong wallet for ${role} portal: connected ${shortAddr(session.address)}, expected ${shortAddr(expected)}. Switch accounts in Varial.`
    };
  }
  return { ok: true, session, expected };
}

export async function assertRoleWalletForTx(expectedRole) {
  const role = String(expectedRole || "").toLowerCase();
  const expected = getExpectedWalletForRole(role);

  // Re-check live Varial address before signing if a Varial bridge is available
  try {
    const bridge = await resolveVarialBridge();
    if (bridge && typeof bridge.getAddress === "function") {
      const res = await bridge.getAddress();
      const liveAddr = typeof res === "string" ? res : (res?.address || "");
      if (isValidGAddress(liveAddr)) {
        const current = getActiveSession();
        if (!current || current.address !== liveAddr || current.mode === "readonly") {
          saveSession(liveAddr, "varial");
        }
      }
    }
  } catch (_) {}

  const check = verifyRoleWallet(role);
  if (!check.ok) {
    throw new Error(check.reason);
  }
  return check.session;
}

if (window.CVChain) {
  Object.assign(window.CVChain, {
    ROLE_WALLETS,
    getExpectedWalletForRole,
    getActiveSession,
    verifyRoleWallet,
    assertRoleWalletForTx
  });
  document.dispatchEvent(new CustomEvent("cv:chain-ready", { detail: window.CVChain }));
}
