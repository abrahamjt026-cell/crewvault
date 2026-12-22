# CREWVAULT

Escrow bounty and ambassador verification frontend for the Stellar Testnet contest, maintained under [abrahamjt026-cell/crewvault](https://github.com/abrahamjt026-cell/crewvault).

## Repository Structure

* `index.html` — Main entry point
* `welcome.html` — Onboarding / landing view
* `ambassador.html` — Ambassador portal view
* `manager.html` — Bounty/escrow management view
* `evidence.html` — Audit trail, Threat Model & Failure-Mode Matrix, Local Storage Reset/QA Runbook, and Stellar Testnet lifecycle log
* `cv-chain.js` — Chain/contract integration logic
* `cv-wallet.js` — Wallet connection helpers
* `cv-store.js` — Local state & `CrewvaultProofGuard` duplicate handling
* `cv-theme.js` & `cv-theme.css` — Theme and styling
* `listBounties_new.js` — Bounty listing utilities
* `assets/` — Brand and media assets

## Local Preview

Serve the files locally (for example, on `http://127.0.0.1:8090`):

```powershell
python -m http.server 8090
