# <img src="./assets/crewvault-logo.svg" alt="CrewVault logo" width="220" />

[![Network](https://img.shields.io/badge/network-stellar%20testnet-111827)](https://github.com/abrahamjt026-cell/crewvault)
[![Status](https://img.shields.io/badge/status-testnet%20frontend%20%2F%20unaudited-334155)](https://github.com/abrahamjt026-cell/crewvault)

Escrow bounty coordination, ambassador workflows, and verification evidence UI for Stellar Testnet.

> **Scope & Trust Boundary:** This repository currently contains the static frontend, client-side state/guard logic, and audit documentation—not a mainnet-audited smart contract suite. Treat all Testnet records as unfinalized until Section 4 of `evidence.html` is populated with confirmed ledger numbers, UTC close timestamps, and Stellar Expert transaction hashes.

## Architecture & Entry Points

| Artifact | Responsibility | Notes |
| :--- | :--- | :--- |
| `index.html` | Primary application entry point | Navigation and core workflow shell |
| `welcome.html` | Onboarding and landing view | Initial context and routing |
| `ambassador.html` | Ambassador workflow surface | Contributor-facing actions |
| `manager.html` | Escrow / bounty management view | Operator controls |
| `evidence.html` | Threat model, QA runbook, and lifecycle log | Houses `CrewvaultProofGuard` notes and Section 4 Testnet proof table |
| `cv-chain.js` | Chain interaction layer | RPC / network call wiring |
| `cv-wallet.js` | Wallet integration | Connection and signing lifecycle |
| `cv-store.js` | Client state & duplicate protection | Local state persistence and guard checks |
| `cv-theme.js`, `cv-theme.css` | Design system & theming | Shared styling tokens |
| `listBounties_new.js` | Bounty listing utilities | Feed shaping and rendering |
| `assets/` | Static brand and media assets | Logos and imagery (verify relative paths across hosts) |

## Local Development

Zero-build static serving over loopback:

```powershell
python -m http.server 8090 --bind 127.0.0.1
