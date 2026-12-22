(() => {
  const KEY = "cv_portal_state_v1";

  const SEED = {
    bounties: [
      { id: "B-101", title: "Thread on Soroban Escrow", reward: "150 XLM", status: "available" },
      { id: "B-102", title: "Testnet Demo Clip on X", reward: "250 XLM", status: "available" },
      { id: "B-103", title: "Community Onboarding Guide", reward: "100 XLM", status: "available" }
    ],
    proofs: [
      { id: "P-201", bountyId: "B-101", handle: "@AbrahamJT9", url: "https://x.com/AbrahamJT9/status/1", wallet: "GDEFAULT...TEST", status: "pending" },
      { id: "P-202", bountyId: "B-102", handle: "@AbrahamJT9", url: "https://x.com/AbrahamJT9/status/2", wallet: "GDEFAULT...TEST", status: "approved" },
      { id: "P-203", bountyId: "B-103", handle: "@AbrahamJT9", url: "https://x.com/AbrahamJT9/status/3", wallet: "GDEFAULT...TEST", status: "cancelled" }
    ]
  };

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) {
        localStorage.setItem(KEY, JSON.stringify(SEED));
        return structuredClone(SEED);
      }
      const parsed = JSON.parse(raw);
      return {
        bounties: Array.isArray(parsed.bounties) ? parsed.bounties : structuredClone(SEED.bounties),
        proofs: Array.isArray(parsed.proofs) ? parsed.proofs : structuredClone(SEED.proofs)
      };
    } catch {
      return structuredClone(SEED);
    }
  }

  function save(state) {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
    document.dispatchEvent(new CustomEvent("cv:state-changed", { detail: state }));
  }

  function addBounty({ title, reward }) {
    const state = load();
    const id = `B-${Math.floor(104 + Math.random() * 890)}`;
    state.bounties.unshift({ id, title: title.trim(), reward: (reward || "100 XLM").trim(), status: "available" });
    save(state);
  }

  function submitProof({ bountyId, handle, url, wallet }) {
    const state = load();
    const id = `P-${Math.floor(204 + Math.random() * 790)}`;
    state.proofs.unshift({
      id,
      bountyId,
      handle: handle.trim() || "@Ambassador",
      url: url.trim(),
      wallet: (wallet || window.CVWallet?.get() || "Not connected").trim(),
      status: "pending"
    });
    save(state);
  }

  function setProofStatus(proofId, status) {
    const state = load();
    const item = state.proofs.find((p) => p.id === proofId);
    if (!item) return;
    item.status = status;
    if (status === "approved") {
      const b = state.bounties.find((x) => x.id === item.bountyId);
      if (b) b.status = "claimed";
    }
    save(state);
  }

  function counts(state = load()) {
    const available = state.bounties.filter((b) => b.status === "available").length;
    const approved = state.proofs.filter((p) => p.status === "approved").length;
    const pending = state.proofs.filter((p) => p.status === "pending").length;
    const cancelled = state.proofs.filter((p) => p.status === "cancelled").length;
    return { available, approved, pending, cancelled };
  }

  window.CVStore = { load, save, addBounty, submitProof, setProofStatus, counts };
})();
