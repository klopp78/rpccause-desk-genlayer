# RpcCause Desk
RPC evidence triage with scope-bound GenLayer reviews and a complete browser workflow.

## Problem and boundary
An RPC HTTP 401 is not itself evidence of a provider outage or quota exhaustion.
Operators need to separate a reported symptom from documentary support for a specific
service and time interval. RpcCause preserves two complete public source snapshots,
validator-checked classification, named review and reporter acknowledgment.

This is **documentary evidence classification**, not independently measured availability,
verified billing usage, root-cause certification, a service-credit calculation, an RPC
proxy or automatic endpoint failover. No private credentials, account screenshots,
tokens or billing information should be submitted. Every field is public on-chain.

## Use the app
https://klopp78.github.io/rpccause-desk-genlayer/

1. Reads and exports require no wallet. Inspect any case's Documents and Receipt views.
   Page counters describe the displayed records, including revisions, not unique incidents
   or organic users. Open Previous revision or Current revision to follow its history.
2. Select OKX or browser wallet, connect to Studionet (61999), then New.
   Identify a public service and endpoint; a past interval of at most seven days within
   the last 90 days; reported HTTP 400-599; a short public observation; and a distinct
   named reviewer. Endpoint/source URLs must be unambiguous HTTPS DNS URLs without queries.
3. Supply separate quota and provider-status references and their complete UTF-8 texts
   (30-6,000 bytes each), plus exact supporting anchors selected in those texts.
   The fixed texts and anchors are content-bound at filing; retrieval later
   must match them exactly. References need not be independent authorities.
4. Confirm the displayed estimated test-GEN fee. The app derives a nonce-specific case
   ID before sending; it does not read a global latest record to identify your case.
5. The named reviewer connects and runs Assess evidence before the deadline.
   Validators independently fetch both full sources, compare raw validated model fields,
   source states, full snapshot hashes and classification against the same immutable scope.
   Models return three strict booleans only. Exported positive anchors come from the
   precommitted documents, never model-generated wording. The full context and anchors
   are assessed together; an anchor's mere presence does not produce positive support.
6. The reporter acknowledges the finalized review, or revises its evidence while retaining
   the service, endpoint, interval and reviewer. No approval carries into a revision.
   Acknowledgment also records an inconclusive result; it does not turn it into a pass.
7. The reporter can withdraw, or expire an uncompleted review after its deadline.
   Previous records stay readable; there are no deposits or payments to become locked.

## Results
- quota_supported: documentary support for exhausted quota in the agreed scope.
- incident_supported: documentary support for a provider incident in that scope.
- mixed_support: both kinds of support; no arbitrary winner.
- inconclusive: missing scope, failed retrieval, malformed responses or no sufficient support.

The reporter's observation is an assertion, not authenticated telemetry.
Sources are reporter-nominated and visible to the named reviewer, **not authenticated as
provider-owned by the contract**. A malicious source, a misleading fixture, or model error
can still lead to a mistaken interpretation. The reviewer's wallet is named, not proof of
a human's independence or of affiliation with the provider. The controlled fixture
exception is explicit in the prompt; it must never be presented as a real provider case.
Independent validator fetching is not proof of independent information sources.

## Integrity
Canonical sorted ASCII JSON is committed with SHA-256. Both full source texts are stored
before review; nothing is truncated. Each validator compares every consequential field,
including raw strict booleans, exact supporting anchors, scope flag, classification,
HTTP status, retrieval state and both observed hashes. User info, query strings, explicit
ports, ambiguous authorities, IP literals and duplicate JSON keys are rejected.

The frontend uses genlayer-js, not ordinary ethers contract calls. It verifies contract
version/network, selected account before signing, fee estimates, successful FINALIZED
execution and exact record readback. Pending hashes survive refresh to avoid duplicate
sends. ACCEPTED alone is never shown as completed. No asset value is sent.

## Verify and develop
```sh
pip install -r requirements-test.txt
GENVM_VERSION=v0.6.0-rc19 pytest tests -q
genvm-lint lint contracts/rpc_cause.py
npm ci --ignore-scripts
npm test
npm run build
npm run verify
```

Direct Mode uses mocked web/model responses and tests contract behavior, not semantic AI
accuracy. Public CI runs Direct Mode, browser-core tests, GenVM lint and reproducible build.
Live source-match and finalized transaction evidence are added after deployment.

## Origin and distinction
GenLayer builders raised an RPC quota exhaustion / 401 problem:
https://discord.com/channels/1237055789441487021/1237114454877929482/1586295455640453121

Official discussion of separating selection from checking:
https://x.com/GenLayer/status/2137286543144603721

Unlike incident logging or service-credit settlement, this application preserves the
symptom/source distinction and scope-bound contradictory documentary support. It
neither issues payments nor purports to restore a node.
