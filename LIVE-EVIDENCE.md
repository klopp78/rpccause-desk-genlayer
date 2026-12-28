# RpcCause Desk: live verification
Network: GenLayer Studionet, chain 61999. No mainnet and no asset transfers.

- App: https://klopp78.github.io/rpccause-desk-genlayer/
- Contract: https://explorer-studio.genlayer.com/address/0x98D9A933895aFbb6137D6b8Af7D3630b7301bE0a
- Version: rpccause.2
- Source SHA-256 (LF normalized, terminal whitespace trimmed):
  94cce51e15e0f087cab79749b38718bf5d1ce5861e39325db973751f110a6d1b
- Case: 776aed78d32fe502fe1f5f4d5bbafa9d480a1b7815c52657b8888f9ad29dcd50
- Reporter: 0xe22d4dc6865bd451411479d3a146eafbd87d156b
- Named reviewer: 0x1ca1256c6b1ac85dfcefef6fe3fa2bae996ec271

The two accounts are operator-controlled. ExampleRPC is explicitly a fictional
controlled fixture, not Conduit or another real provider. This is not organic adoption,
authenticated billing evidence, independent human review or an uptime measurement.

## Four finalized transactions
Each was independently checked as FINALIZED, finalized/accepted, FINISHED_WITH_RETURN
and zero userValue. The read-only verifier checks exact signing parties, destination,
function names and complete arguments.

1. Deploy:
   https://explorer-studio.genlayer.com/tx/0xad4248f53b9e9d8ed4860a86501550698bb979c9955a2c8f3bf73c337d643a40
2. File:
   https://explorer-studio.genlayer.com/tx/0xfb2a2f89ce5053858f95b6cc6a7ad9d3e042641da9ff8aa8f4553087348b015f
3. Consensus assessment:
   https://explorer-studio.genlayer.com/tx/0xc0631234be97920cf48345960ce282be6d2a95bcc21aafde541ca2bab7ec1178
4. Reporter acknowledgment:
   https://explorer-studio.genlayer.com/tx/0xd21c075fdb663ec700c956383e1ff4422e7d66b918cbd12f50433ec7c8ce2166

Studio used Normal (Full Consensus), not leader-only simulation.
The browser app was checked against the finalized records on desktop and 390px mobile:
no horizontal overflow, bitmap asset loaded, source texts and committed anchors visible.
Its wallet writes use genlayer-js fee estimation, account/network checks, finalized
execution and exact readback. These demo writes were submitted through Studio;
no claim is made that an external user exercised the browser wallet write path.

## Actual result
The case is acknowledged and the current effective revision.
The three raw flags are true/true/false for scope/quota/incident support.
Classification is quota_supported, reason compared.
Both complete source requests returned HTTP 200, verified, with expected=observed SHA-256:

- Quota: 30183cf7ab603873e456528caf460f46f1576c0b404d96beb2ff1d32244f446d
- Status: 8a7e622b834c814f3f3d37d3eabdd2b9f7577a7fb8e4bea45bbea9fc4f450ff9
- Config: b4586f2dec7f20b864694b855bb64a51c928851dcdd50342c026b8d1e5fbb4a3

Positive quota evidence uses the exact anchor committed at filing:
"For this fixture's endpoint and interval, its monthly API quota was exhausted."
No incident anchor is exported as positive support. Absence of an incident announcement
does not prove the provider was operational.

## Reproduce
`npm ci --ignore-scripts && npm run verify` independently checks source, all transactions,
both full remote files, configuration and current state. The verifier never signs.
Public CI: https://github.com/klopp78/rpccause-desk-genlayer/actions

48 official Direct Mode tests (mocked web/model), six browser-core tests, GenVM lint,
and a reproducible Vite build. Adversarial tests cover raw type errors, contradictory
flags, invented/replaced anchors, snapshot mutations, roles, replay, stale parents,
scope changes, exact expiry and recovery. Model mock tests do not prove semantic accuracy.

## Development correction
A preliminary version used model-selected quotations in exact consensus comparison
and ended UNDETERMINED; it did not create an accepted review. The final version binds
quotes before assessment and compares strict boolean decisions and independently
retrieved complete evidence. A source-match check also detected a stale same-name
Studio import. Neither earlier instance is submitted as the working deployment.
