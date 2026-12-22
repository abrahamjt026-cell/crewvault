(() => {
  const ADDR_KEY = "cv_wallet_address";
  const AUTH_KEY = "cv_wallet_auth_mode";
  const HORIZON_TESTNET = "https://horizon-testnet.stellar.org";
  const FRIENDBOT = "https://friendbot.stellar.org";

  const isValidG = (a) => /^G[A-Z2-7]{55}$/.test((a || "").trim());
  const shortAddr = (a) => (!a || a.length < 12 ? (a || "Not connected") : `${a.slice(0,5)}...${a.slice(-5)}`);

  function getSaved() {
    try {
      return {
        address: (localStorage.getItem(ADDR_KEY) || "").trim(),
        mode: (localStorage.getItem(AUTH_KEY) || "").trim()
      };
    } catch { return { address: "", mode: "" }; }
  }

  function setSaved(address, mode = "readonly") {
    try {
      if (address) {
        localStorage.setItem(ADDR_KEY, address.trim());
        localStorage.setItem(AUTH_KEY, mode);
      } else {
        localStorage.removeItem(ADDR_KEY);
        localStorage.removeItem(AUTH_KEY);
      }
    } catch {}
  }

  async function refreshUI(statusEl) {
    const { address, mode } = getSaved();
    document.querySelectorAll("[data-cv-wallet-btn]").forEach((btn) => {
      btn.textContent = address ? shortAddr(address) : "Connect Wallet";
      btn.title = address ? `${address} (${mode || "readonly"})` : "Connect Stellar Testnet wallet";
    });
    document.querySelectorAll("[data-cv-wallet-address]").forEach((el) => {
      el.textContent = address || "Not connected";
    });

    if (!address) {
      document.querySelectorAll("[data-cv-wallet-balance]").forEach((el) => {
        el.textContent = "Testnet XLM:  -  (Not connected)";
      });
      return;
    }

    try {
      const info = window.CVChain
        ? await window.CVChain.fetchHorizonAccount(address)
        : await (async () => {
            const r = await fetch(`${HORIZON_TESTNET}/accounts/${encodeURIComponent(address)}`, { cache: "no-store" });
            if (r.status === 404) return { exists: false, xlm: "0.0000", error: "Unfunded on Testnet" };
            const d = await r.json();
            const n = (d.balances || []).find((b) => b.asset_type === "native");
            return { exists: true, xlm: n ? Number(n.balance).toFixed(4) : "0.0000", error: "" };
          })();

      const tag = mode === "extension" ? "Signer Ready" : "Read-Only";
      const text = info.exists ? `Testnet XLM: ${info.xlm} · ${tag}` : `Unfunded on Testnet · ${tag}`;
      document.querySelectorAll("[data-cv-wallet-balance]").forEach((el) => { el.textContent = text; });
      if (statusEl) statusEl.textContent = info.error || `Synced with Horizon Testnet (${tag})`;
    } catch (e) {
      if (statusEl) statusEl.textContent = e.message || "Horizon check failed";
    }
  }

  function ensureModal() {
    let backdrop = document.getElementById("cvWalletModal");
    if (backdrop) return backdrop;
    backdrop = document.createElement("div");
    backdrop.id = "cvWalletModal";
    backdrop.className = "cv-modal-backdrop";
    backdrop.innerHTML = `
      <div class="cv-modal" role="dialog" aria-modal="true" aria-label="Connect Stellar Testnet Wallet">
        <div class="cv-row">
          <h3 style="margin:0;font-size:16px;">Connect Freighter (Testnet)</h3>
          <button id="cvWalletClose" class="cv-btn cv-btn-sm" type="button">Close</button>
        </div>
        <p class="cv-muted">Uses <code>@stellar/freighter-api</code> ESM + Horizon Testnet signing.</p>
        <button id="cvWalletDetect" class="cv-btn cv-btn-primary" type="button">Connect Freighter Wallet</button>
        <input id="cvWalletInput" class="cv-input" type="text" placeholder="Or paste G... for Read-Only inspect" autocomplete="off" />
        <div id="cvWalletStatus" class="cv-muted"></div>
        <div class="cv-row" style="justify-content:space-between;">
          <button id="cvWalletFund" class="cv-btn cv-btn-sm" type="button">Friendbot XLM</button>
          <div class="cv-actions">
            <button id="cvWalletClear" class="cv-btn cv-btn-sm" type="button">Disconnect</button>
            <button id="cvWalletSave" class="cv-btn cv-btn-primary cv-btn-sm" type="button">Read-Only</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);

    const statusEl = backdrop.querySelector("#cvWalletStatus");
    const inputEl = backdrop.querySelector("#cvWalletInput");
    const close = () => backdrop.classList.remove("open");

    backdrop.addEventListener("click", (e) => { if (e.target === backdrop) close(); });
    backdrop.querySelector("#cvWalletClose").addEventListener("click", close);

    backdrop.querySelector("#cvWalletDetect").addEventListener("click", async () => {
      statusEl.textContent = "Connecting Freighter on Testnet...";
      try {
        if (!window.CVChain) throw new Error("Chain module still loading; retry in 1s.");
        const session = await window.CVChain.connectFreighterTestnet();
        inputEl.value = session.address;
        await refreshUI(statusEl);
        document.dispatchEvent(new CustomEvent("cv:wallet-changed", { detail: session }));
        close();
      } catch (err) {
        statusEl.textContent = err.message || "Freighter connection failed.";
      }
    });

    backdrop.querySelector("#cvWalletSave").addEventListener("click", async () => {
      const addr = inputEl.value.trim();
      if (!isValidG(addr)) { statusEl.textContent = "Enter a valid 56-char G... address."; return; }
      setSaved(addr, "readonly");
      await refreshUI(statusEl);
      document.dispatchEvent(new CustomEvent("cv:wallet-changed", { detail: { address: addr, mode: "readonly" } }));
      close();
    });

    backdrop.querySelector("#cvWalletFund").addEventListener("click", async () => {
      const addr = inputEl.value.trim() || getSaved().address;
      if (!isValidG(addr)) { statusEl.textContent = "Enter a G... address first."; return; }
      statusEl.textContent = "Funding via Friendbot...";
      try {
        await fetch(`${FRIENDBOT}?addr=${encodeURIComponent(addr)}`);
        await refreshUI(statusEl);
        statusEl.textContent = "Funded on Testnet.";
      } catch (e) { statusEl.textContent = e.message; }
    });

    backdrop.querySelector("#cvWalletClear").addEventListener("click", async () => {
      setSaved("", "");
      inputEl.value = "";
      await refreshUI(statusEl);
      document.dispatchEvent(new CustomEvent("cv:wallet-changed", { detail: { address: "", mode: "" } }));
      close();
    });

    return backdrop;
  }

  function openModal() {
    const b = ensureModal();
    b.querySelector("#cvWalletInput").value = getSaved().address;
    b.querySelector("#cvWalletStatus").textContent = "";
    b.classList.add("open");
  }

  document.addEventListener("DOMContentLoaded", () => {
    refreshUI();
    document.querySelectorAll("[data-cv-wallet-btn]").forEach((btn) => btn.addEventListener("click", openModal));
    document.querySelectorAll("[data-cv-wallet-disconnect]").forEach((btn) => btn.addEventListener("click", () => {
      setSaved("", "");
      refreshUI();
    }));
  });
  document.addEventListener("cv:chain-ready", () => refreshUI());

  window.CVWallet = { get: () => getSaved().address, getSession: getSaved, open: openModal, connect: openModal, disconnect: () => { setSaved("", ""); refreshUI(); }, refresh: refreshUI };
})();
