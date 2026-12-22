async function listBounties() {
  currentStep = "listBounties";
  out("Reading on-chain bounties from Soroban RPC...");
  try {
    const [health, ledger] = await Promise.all([
      rpcCall("getHealth"),
      rpcCall("getLatestLedger")
    ]);

    const sdk = await loadStellarSdk();
    const { Address, xdr, scValToNative, TransactionBuilder, Networks, Account, Contract } = sdk;

    const durability =
      xdr?.ContractDurability?.persistent?.() ??
      xdr?.ContractDataDurability?.persistent?.() ??
      null;

    let instanceEntries = [];
    let ledgerError = null;

    if (durability) {
      try {
        const contractAddr = Address.fromString(CONTRACT_ID);
        const contractKey = xdr.LedgerKey.contractData(
          new xdr.LedgerKeyContractData({
            contract: contractAddr.toScAddress(),
            key: xdr.ScVal.scvLedgerKeyContractInstance(),
            durability
          })
        );
        const resp = await rpcCall("getLedgerEntries", {
          keys: [contractKey.toXDR("base64")]
        });
        instanceEntries = resp?.entries || [];
      } catch (e) {
        ledgerError = e?.message || String(e);
      }
    } else {
      ledgerError = "ContractDurability enum not found on ESM xdr";
    }

    const decoded = [];
    for (const entry of instanceEntries) {
      try {
        const le = xdr.LedgerEntry.fromXDR(entry.xdr, "base64");
        const data = le.data();
        if (data.switch().name === "contractData") {
          const cd = data.contractData();
          decoded.push({
            durability: cd.durability?.().name || "unknown",
            key: scValToNative ? scValToNative(cd.key()) : "scval",
            val: scValToNative ? scValToNative(cd.val()) : "scval"
          });
        }
      } catch (_) {}
    }

    const probes = [];
    const sourceAcct = new Account(
      connectedAddress || "GCI46CAYIS3OPCWNMCBMQYDSDMLQGQWXY35CC43J4D4BGSWGCNHHXC7Z",
      "0"
    );
    const contract = new Contract(CONTRACT_ID);

    const calls = [
      { label: "get_count", method: "get_count", args: [] },
      { label: "bounty_count", method: "bounty_count", args: [] }
    ];

    for (const c of calls) {
      try {
        const tx = new TransactionBuilder(sourceAcct, {
          fee: "100",
          networkPassphrase: PASSPHRASE || Networks.TESTNET
        })
          .addOperation(contract.call(c.method, ...c.args))
          .setTimeout(30)
          .build();

        const sim = await rpcCall("simulateTransaction", {
          transaction: tx.toXDR()
        });
        const retval = sim?.results?.[0]?.xdr;
        probes.push({
          call: c.label,
          ok: !sim?.error,
          error: sim?.error || null,
          retvalXdr: retval ? retval.slice(0, 120) + (retval.length > 120 ? "..." : "") : null
        });
      } catch (e) {
        probes.push({ call: c.label, ok: false, error: e?.message || String(e) });
      }
    }

    out({
      contract: CONTRACT_ID,
      wallet: connectedAddress || "Not connected",
      rpcStatus: health.status,
      latestLedger: ledger.sequence,
      passphrase: PASSPHRASE,
      ledgerError,
      instanceEntryCount: instanceEntries.length,
      decoded,
      probes
    });
  } catch (err) {
    reportErr("List bounties error", err);
  }
}
