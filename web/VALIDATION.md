# LunarX Parking V2 — Visual/Pátio Beta Validation

Validation date: 2026-09-27 (America/Sao_Paulo)

This record covers the internal `LunarX_Parking_V2_VISUAL_PATIO_BETA` candidate built from the supplied Phase 3 Final Beta. Product version `2.0.0`, schema version `3`, the `lunarx_parking_modular_v1_*` storage namespace, modular offline HTML/CSS/JavaScript architecture, and existing local data model were intentionally preserved.

## Source preservation

- The supplied beta ZIP was copied unchanged before source edits.
- The candidate was modified in a separate extracted working tree rather than rebuilt from scratch.
- No existing storage keys were renamed and no schema-version bump was introduced.
- The official bundled LunarX Parking logo asset is unchanged.
- Unaffected modules for pricing, customers/Club/Mensalistas, cash, history, backup, printing, constants, storage, and utilities remain structurally intact unless explicitly noted by the final manifest hash comparison.

## Implemented acceptance checks

- Standalone `Entrada` navigation and `tab-entry` markup are absent. A single `Pátio` destination contains both the entry form and live-yard area.
- The entry block remains gated by `entry.use`; the yard block remains gated by `yard.view`; vehicle edit and checkout keep `yard.edit` and `checkout.finalize`. Entry-only and yard-only users can reach the shared Pátio without gaining the other section's permission.
- Legacy runtime requests for the old `entry` tab are redirected safely to `yard`.
- Operational topbar has the parking-establishment logo hook/name and no bundled official LunarX product logo. The official product logo/name remain in the drawer and entry surfaces. Printing continues to use `config.logoApp` for establishment identity.
- Startup intro uses the local product logo, runs from application initialization only, and has reduced-motion handling.
- `Saídas do caixa` is derived from paid finalized records; `PENDENTE` exits remain physical/history records but are excluded from that paid list and received-revenue/payment-mix calculations.
- Open pending UI is driven by durable `state.debts`. Cash close does not clear or mutate debts. Backup export uses the complete store snapshot and restore includes `debts`.
- Debt creation/migration uses a stable origin signature so repeated reload/migration does not create duplicates. Settlement rejects `PENDENTE`, preserves payment provenance, and records actual settlement revenue as `RECEITA_PENDENCIA` in the current cash session.
- Dashboard and Relatórios use real state/calculated values only. Service revenue displayed or printed does not count service records whose payment is still `PENDENTE`.

## Deterministic checks executed

### JavaScript / HTML / CSS / local resources

- `node --check` passed for every packaged JavaScript file.
- `tinycss2` parsed all packaged CSS without parser errors.
- HTML parsing found unique IDs and no dead standalone Entrada panel/navigation.
- All local HTML script/stylesheet/image references resolve.
- CSS `url(...)` references resolve locally.
- Runtime source scan found no required `http://` or `https://` dependency in the packaged HTML/CSS/JavaScript.
- A 36-assertion structural/source validation passed all 36 checks, including branding separation, permissions, intro hooks, pending-debt separation, backup debt preservation, old-tab fallback, version/schema/storage compatibility, and local references.

### Critical pending-debt regression harness

The actual packaged production modules (`store.js`, `parking.js`, `cash.js`, `reports.js`, `auth.js`) were loaded in Node with only browser/UI/storage adapters mocked. The following deterministic sequence passed:

1. Open cash state and finalize a vehicle using `PENDENTE`.
2. Confirm one durable OPEN debt is created.
3. Confirm the pending exit is excluded from the production `paidFinished()`/paid-cash path.
4. Execute the production cash-close function and confirm the debt remains OPEN while the physical finalized vehicle is archived out of the current session.
5. Reload the production store and confirm the debt remains open.
6. Open a new cash state and settle with `Dinheiro`; confirm the debt becomes PAID/zero, payment provenance remains, and `RECEITA_PENDENCIA` is recorded in the new cash session.
7. Confirm an attempted settlement using `PENDENTE` is rejected.
8. Create two independent pending occurrences for the same plate with a cash close between them; confirm both remain traceable/open.
9. Reload twice and confirm migration creates no duplicates.
10. Insert a legacy finalized `PENDENTE` record without a debt; confirm migration creates exactly one durable debt and remains idempotent on a second reload.
11. Confirm report payment mix excludes `PENDENTE` while retaining actual Pix/Dinheiro receipts.
12. Confirm unified Pátio navigation accepts either `entry.use` or `yard.view`, but not a user with neither permission.

Result: PASS (`ok: true`), with repeated-debt and legacy-migration assertions satisfied.

### Unified Pátio workflow harness

The production store and parking modules were executed with minimal DOM adapters:

- first valid vehicle entry created an active yard record in vaga 1;
- store emission exposed the new active vehicle immediately to the unified render cycle;
- a second vehicle advanced to vaga 2 when vaga 1 was occupied under reuse allocation;
- the same plate/model/color fields used by the production yard search located the second vehicle;
- entry printing path remained invoked.

Result: PASS (`active: 2`, `emits: 2`, spots `[1, 2]`).

### Dashboard / Relatórios data harness

The production report module was run with empty, mixed, and dense datasets:

- empty dataset produced valid empty states without `NaN`, `undefined`, or broken output;
- mixed dataset covered active yard, paid exit, pending exit, debt settlement, paid/pending service records, Club, Mensalista, open debt, and open cash;
- dense dataset used 120 finalized vehicles, multiple payment methods, services, pending debts, and revenue movements;
- payment mix excluded `PENDENTE`;
- printable report generation completed and retained service lines without counting pending service value as received revenue.

Result: PASS for all three scenarios.

## Browser/runtime limitation

A local HTTP server successfully served the candidate with HTTP 200, and a system Chromium executable was available. However, managed Chromium navigation to both the local server and direct `file://` candidate was blocked by the environment with `net::ERR_BLOCKED_BY_ADMINISTRATOR`. Additional browser flags did not bypass that policy, and no bundled Playwright browser executable was available. Therefore this release does **not** claim a successful live visual/browser-automation pass in this environment. Responsive layout and interaction changes were validated structurally/deterministically, but final visual confirmation on a real browser/device remains a material external check.

No native Windows/Android wrapper build was executed; this candidate is the offline web application contained in the ZIP.

## Packaging gate

The final delivery archive is required to be named `LunarX_Parking_V2_VISUAL_PATIO_BETA.zip`. The final packaging step regenerates file sizes/SHA-256 values in `release-manifest.json`, creates a clean archive from the validated project tree, tests ZIP integrity, extracts it to a clean directory, and reruns deterministic syntax/reference validation against the extracted candidate. The result of that final gate is recorded below after packaging.

**Final archive gate:** PASS. A preliminary clean package containing all 28 project files passed `ZipFile.testzip()`, extracted without error, and the extracted project passed the same 36 structural/source assertions, JavaScript syntax checks, and manifest JSON parsing. The manifest and this validation record were then finalized and the release archive was rebuilt from the same project tree for the final delivery gate.
