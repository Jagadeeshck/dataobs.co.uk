# Product claims register

Every statement the website makes about the DataObs product must have a row here. Pages must not go beyond the wording or ledger state in this file. Requirements 4.3 and 4.5.

- Product repository: `/Users/jagadeeshchandrakandimalla/Desktop/ELK/DataObs` (all source paths below are relative to it).
- Ledger: `docs/product/capability-ledger.yaml` (ledger audit header: 2026-08-13, commit `786c18e69c49cc55bcf1349da803324c60cc7299`; individual entries carry their own `last_audited_at`).
- Date checked: 2026-12-19 (product repo HEAD `0f4cbe0349a038f273d1fac6d201918572ecffe7`).
- Ledger states in use, from `docs/product/capability-status-definitions.md`: `validated`, `functional_unvalidated`, `foundation`, `scaffold`, `not_started`, `optional_integration`. No capability checked here is `validated`.
- Every ledger entry listed below has `release_readiness` of `blocked` or `internal_alpha`. None is `production_candidate`.

## How to use the ledger state on a page

| Ledger state | Allowed page wording |
|---|---|
| `functional_unvalidated` | "implemented, not yet validated" |
| `foundation` | "foundation", "early implementation" |
| `scaffold` | "scaffold" or leave out |
| `not_started` | "future scope" |
| `optional_integration` | "optional interoperability" |

If a page shows a maturity label, it must match the "ledger state" column of the matching row.

## 1. Identity, status and architecture

| # | Claim text | Page | Source file in product repo | Ledger state | Date checked |
|---|---|---|---|---|---|
| 1 | DataObs is an Elasticsearch-native Data Observability and Data Streams Monitoring product. | Product | `README.md` (Status); `docs/product/current-product-baseline.md` §1 | `platform.architecture`: foundation | 2026-12-19 |
| 2 | DataObs is under active development and is not a production release. Capability claims are gated by evidence. | Product (status notice) | `README.md` (Status) | all entries `blocked` or `internal_alpha` | 2026-12-19 |
| 3 | Elasticsearch and Kibana are the authoritative storage and analysis platform. | Product | `README.md` (Product architecture); `current-product-baseline.md` §1 | `integration.elastic`: foundation | 2026-12-19 |
| 4 | OpenTelemetry is an ingestion standard. | Product | `README.md` (Product architecture); `config/otel-collector-config.yaml` | `integration.otel`: functional_unvalidated | 2026-12-19 |
| 5 | OpenLineage is an ingestion standard, with a bounded, tenant-authorized ingestion contract. | Product | `README.md` (Product architecture); `docs/architecture/openlineage-ingestion.md` | `pipeline.openlineage`: functional_unvalidated | 2026-12-19 |
| 6 | The DataObs Console is a React UI for operating the product. | Product | `README.md` (Product architecture) | `console.command`: foundation | 2026-12-19 |
| 7 | Collection foundations exist (Elastic Agent/Fleet/EDOT, DataObs Scanner, PostgreSQL scanning, AWS collection, Kafka observation). Say "foundations", never "support for". | Product (optional) | `README.md` (Product architecture); `current-product-baseline.md` §7 | `platform.collection`: foundation; `data.postgres`: functional_unvalidated; `streams.kafka`: functional_unvalidated; `integration.cloud`: functional_unvalidated | 2026-12-19 |

## 2. The twelve Console routes

The README says these routes are implemented surfaces, and "A route is an implemented surface, not browser or accessibility certification." The page lists them as implemented surfaces only. The ledger has no one-to-one entry for each route, so the table shows the nearest entry. Where there is none, the page must not show a stronger label than the one given.

| # | Claim text | Page | Source file in product repo | Ledger state | Date checked |
|---|---|---|---|---|---|
| 8 | Command Center is an implemented Console surface. | Product | `README.md`; `current-product-baseline.md` §8; ledger `console.command` (route `/`) | `console.command`: foundation | 2026-12-19 |
| 9 | Flow is an implemented Console surface. | Product | same; ledger `console.command` (route `/flow`) | `console.command`: foundation | 2026-12-19 |
| 10 | Assets is an implemented Console surface (catalog and Asset 360). | Product | same; ledger `data.asset360` (routes `/assets`, `/assets/:assetId`) | `data.asset360`: foundation | 2026-12-19 |
| 11 | Pathways is an implemented Console surface (Pathway Inventory and Pathway 360). | Product | same; ledger `data.pathways` (routes `/pathways`, `/pathways/:pathwayId`) | `data.pathways`: functional_unvalidated | 2026-12-19 |
| 12 | Streams is an implemented Console surface (inventory, Topic, Consumer Group, Cluster, Connector and Schema 360). | Product | same; ledger `streams.kafka` (`/streams`), `streams.detail`, `streams.connector_schema_360` | `streams.kafka`: functional_unvalidated; `streams.detail`: foundation; `streams.connector_schema_360`: functional_unvalidated | 2026-12-19 |
| 13 | Data Products is an implemented Console surface (list and detail routes). | Product | same; ledger `monitoring.products` (routes `/data-products`, `/data-products/:productId`) | `monitoring.products`: functional_unvalidated | 2026-12-19 |
| 14 | Data Quality is an implemented Console surface at `/quality`, with monitor authoring and Monitor 360. | Product | `README.md`; `docs/architecture/data-quality-console.md`; ledger `monitoring.data_quality_console_v1` (`/quality/*`) | `monitoring.data_quality_console_v1`: functional_unvalidated | 2026-12-19 |
| 15 | Jobs is an implemented Console surface (Jobs inventory, Job 360, Run 360). | Product | `README.md`; `current-product-baseline.md` §5; ledger `pipeline.jobs` | `pipeline.jobs`: functional_unvalidated. Ledger lists `/jobs` only as `planned:/jobs`; README and baseline describe it as implemented. | 2026-12-19 |
| 16 | Lineage is an implemented Console surface (bounded dataset and column lineage). | Product | `README.md`; `current-product-baseline.md` §5; ledger `data.pathways`, `pipeline.openlineage` | `pipeline.openlineage`: functional_unvalidated. No ledger entry lists a `/lineage` route. | 2026-12-19 |
| 17 | Incidents is an implemented Console surface (Incident Inbox and Workbench). | Product | `README.md`; `current-product-baseline.md` §6; ledger `incidents.core` (`/incidents/:incidentId`), `incidents.workbench` | `incidents.core`: functional_unvalidated; `incidents.workbench`: foundation | 2026-12-19 |
| 18 | Integrations is an implemented Console surface (integrations catalogue). | Product | `README.md`; `current-product-baseline.md` §8 | No dedicated ledger entry. Nearest: `console.command`: foundation. Do not label stronger than foundation. | 2026-12-19 |
| 19 | Onboarding is an implemented Console surface. | Product | `README.md`; `current-product-baseline.md` §8 | No dedicated ledger entry. Nearest: `console.command`: foundation. Do not label stronger than foundation. | 2026-12-19 |
| 20 | Browser and accessibility certification of the Console has not been completed. | Product (status notice or footnote) | `README.md`; `current-product-baseline.md` §8, §12; ledger `console.validation` | `console.validation`: scaffold | 2026-12-19 |

## 3. Signal path

| # | Claim text | Page | Source file in product repo | Ledger state | Date checked |
|---|---|---|---|---|---|
| 21 | The signal path runs from quality check to OpenTelemetry, Collector, Elasticsearch, finding, incident, then Slack, PagerDuty or ServiceNow. | Product | `README.md` (Development and evidence, signal-path contract); `current-product-baseline.md` §6, §11 | `integration.otel`: functional_unvalidated; `incidents.core`: functional_unvalidated | 2026-12-19 |
| 22 | Incidents are deduplicated and notification outcomes are redaction-safe. | Product | `README.md`; `current-product-baseline.md` §6 | `incidents.core`: functional_unvalidated | 2026-12-19 |
| 23 | The end-to-end signal path is a defined contract. The ledger records that no successful retained hosted artifact (`e2e-signal-path`) exists for the audited head. Do not say the path is proven or tested end to end. | Product | `docs/product/capability-ledger.yaml` (`incidents.core` and `integration.otel` blockers); `README.md` | `incidents.core`: functional_unvalidated | 2026-12-19 |
| 24 | Autonomous remediation is not enabled. | Product (optional) | `README.md` (Safety boundary); `current-product-baseline.md` §6 | `incidents.workbench`: foundation | 2026-12-19 |

## 4. Six pillars

The README names the pillars: Platform, Data Pipeline, Data, FinOps and Cost, Business, and AI and Agent. It says the latter differentiating pillars remain future scope unless the ledger records evidence.

| # | Claim text | Page | Source file in product repo | Ledger state | Date checked |
|---|---|---|---|---|---|
| 25 | The product targets a six-pillar model: Platform, Data Pipeline, Data, FinOps and Cost, Business, AI and Agent. | Product | `README.md`; ledger `canonical_pillars` | n/a (model, not a capability) | 2026-12-19 |
| 26 | Platform, Data Pipeline and Data are the current focus. Show it as focus, not as completion. Entries in these pillars range from `foundation` to `functional_unvalidated`, and `platform.iam` and `platform.backup_restore` are `not_started`. | Product | ledger entries with `pillar: platform`, `data_pipeline`, `data` | mixed: foundation, functional_unvalidated, not_started | 2026-12-19 |
| 27 | FinOps and Cost is future scope. | Product | `README.md`; `current-product-baseline.md` §13; ledger `future.finops` | `future.finops`: not_started | 2026-12-19 |
| 28 | Business is future scope. Business Reliability Scorecards are not started. | Product | `README.md`; `current-product-baseline.md` §13; ledger `future.business` | `future.business`: not_started | 2026-12-19 |
| 29 | AI and Agent is future scope. AI and Agent Observability and DataObs Advisor are not started. | Product | `README.md`; `current-product-baseline.md` §13; ledger `future.ai_agent`, `future.advisor` | `future.ai_agent`: not_started; `future.advisor`: not_started | 2026-12-19 |

Note on pillar tags: the ledger tags `monitoring.products` (Data Products, SLOs, Product 360, RCA) with `pillar: business`, state `functional_unvalidated`. The Data Products Console route (claim 13) is therefore implemented, but this does not make the Business pillar current scope. The README and baseline still treat Business as future scope. The site follows the README and baseline.

## 5. Forbidden and unsupported claims

The site must not make these claims, in any page, meta tag, JSON-LD block or alt text. Requirements 4.1, 4.2.

| Forbidden claim | Why | Source |
|---|---|---|
| "production-ready", "production ready", "enterprise-ready" | `README.md`: "This repository is not a production release yet." Every checked ledger entry is `blocked` or `internal_alpha`. | `README.md`; `current-product-baseline.md` §12 (Beta 1 is NO_GO) |
| "certified", "certification", "fully certified" (about the product, a connector, a route or a platform) | README: routes are not browser or accessibility certification. Local tests and configuration are not hosted certification. | `README.md`; `current-product-baseline.md` §11 |
| "generally available", "GA" | No capability is `validated` and no entry is `production_candidate`. | `capability-status-definitions.md`; ledger |
| "universal connector support", "supports any source", "connects to everything" | README: collection foundations do not imply universal connector support. | `README.md` (Product architecture) |
| Support or certification for Airflow, dbt, Spark, Kafka or AWS as a platform | README: normalizers reflect only covered fixtures and are not claims of universal Airflow, dbt, Spark, Kafka or AWS certification. `pipeline.adapters` is `functional_unvalidated`. Live AWS certification is pending. | `README.md`; `current-product-baseline.md` §7; ledger `pipeline.adapters`, `integration.cloud` |
| Snowflake, Databricks, BigQuery, Azure, Trino, Presto, MySQL, MariaDB, SQL Server, Oracle, RabbitMQ or Google Pub/Sub "supported" | Registration or fixture validation is not a support claim. | `current-product-baseline.md` §7, SQL engine integrations |
| FinOps, cost observability, Business scorecards, AI or agent observability as available features | `not_started`. | ledger `future.*`; `current-product-baseline.md` §13 |
| Autonomous or automatic remediation | Not enabled. Actions require explicit approval. | `README.md` (Safety boundary) |
| Backup/restore, OIDC/RBAC or high availability as proven capabilities | `platform.iam` and `platform.backup_restore` are `not_started` in the ledger. Hosted evidence is incomplete. | ledger; `current-product-baseline.md` §12 |
| "vendor-neutral" or "consultancy-only" as a description of DataObs | Requirement 1.4. The product is Elasticsearch-native. | `requirements.md` |
| Grafana, OpenSearch or Alloy as part of the product | Optional interoperability only. Elasticsearch stays authoritative. POC, demo and sample assets are not production components. | ledger `integration.optional`; `README.md` (Deployment and releases) |
| Open source | DataObs is proprietary software owned by KJC InfoTech Limited. The source is publicly visible. | `README.md` (License) |

Lint (`scripts/lint-site.mjs`) already blocks: "production-ready", "production ready", "certified", "generally available", "vendor-neutral", "consultancy-only". The remaining rows above are enforced by review.

## 7. Added at final checkpoint (task 9)
Rows for statements on `product/index.html` and `index.html` that had no row above.
| # | Claim text | Page | Source file in product repo | Ledger state | Date checked |
|---|---|---|---|---|---|
| 30 | Collectors send telemetry and lineage through OpenTelemetry and OpenLineage to a Collector, which writes to Elasticsearch. Kibana and the DataObs Console read from it (architecture diagram). | Product | `README.md` (Product architecture); `config/otel-collector-config.yaml` | `integration.otel`: functional_unvalidated; `pipeline.openlineage`: functional_unvalidated; `integration.elastic`: foundation | 2026-12-19 |
| 31 | The source is publicly visible on GitHub. DataObs is proprietary software owned by KJC InfoTech Limited. | Product | `README.md` (License) | n/a (licensing) | 2026-12-19 |
| 32 | Pillar card text: Platform "foundations"; Data Pipeline covers jobs, runs and OpenLineage-based visibility; Data covers assets, pathways, streams and data quality. Shown as "Current focus" only. | Product | ledger `platform.*`, `pipeline.jobs`, `pipeline.openlineage`, `data.*`, `streams.*` | mixed (see claim 26) | 2026-12-19 |
| 33 | Home: DataObs is an Elasticsearch-native data observability product in active development, using Elasticsearch and Kibana for storage and analysis, with OpenTelemetry and OpenLineage ingestion and a Console. | Home | same as claims 1 to 6 | see claims 1 to 6 | 2026-12-19 |
| 34 | Home signal cards (Freshness, Quality, Lineage, Volume) describe what DataObs helps you see. Mapped: Freshness to `data.postgres` (freshness) and `quality.asset_trust`; Quality to `data.quality_drift`; Lineage to `data.pathways` and `pipeline.openlineage`. **Volume (row-count drops, spikes, partition gaps) has no matching ledger entry.** Delivery of a capability is not claimed as validated. Cards sit under the page's "in development" framing. | Home | ledger `data.postgres`, `quality.asset_trust`, `data.quality_drift`, `data.pathways`, `pipeline.openlineage` | all functional_unvalidated; Volume: none | 2026-12-19 |
## 8. Pages ported from the previous site (2026-12-19)
Rows for statements on the four pages ported from the previous site. Services, how-we-work and the old AgentGuard design text are not checked against the product ledger.
| # | Claim text | Page | Source file in product repo | Ledger state | Date checked |
|---|---|---|---|---|---|
| 35 | Cluster Health Audit £750 fixed, 2–3 days. Cluster Remediation £2,000–£5,000 optional. Observability Assessment Sprint from £2,500, 1 week. OTEL Foundation Build from £5,000, 2–3 weeks. Elastic/OpenSearch DataOps Build from £4,000, 2 weeks. AI Agent Telemetry PoC from £3,000, 1–2 weeks. SIEM and Compliance Evidence Pack from £3,500, 1–2 weeks. DPE Managed Deployment from £3,500, 1–2 weeks. | services/ | previous site (origin/main `services.html`) | owner content, not ledger-checked | 2026-12-19 |
| 36 | Package deliverables, including "DataObs enrichment layer configuration", the ECS-aligned event schema and SIEM detection rules. A free architecture review is offered. | services/ | previous site (origin/main `services.html`) | owner content, not ledger-checked | 2026-12-19 |
| 37 | Founder-led specialist consultancy with 6 years of Elasticsearch and OpenSearch specialisation. Based in Edinburgh, available for remote contracts across the UK and Europe. | how-we-work/ | previous site (origin/main `how-we-work.html`) | owner content, not ledger-checked | 2026-12-19 |
| 38 | DPE is a free, open-source framework. It is self-deployable for free or available as a paid managed engagement. (See open point 7.) | how-we-work/ | previous site (origin/main `how-we-work.html`) | owner content, not ledger-checked | 2026-12-19 |
| 39 | Diagrams are reference patterns with example values. The listed technologies are tools DataObs works with. | how-we-work/ | previous site (origin/main `how-we-work.html`) | owner content, not ledger-checked | 2026-12-19 |
| 40 | AgentGuard is in development and early access, not available today. | agentguard/ | `docs/product/capability-ledger.yaml` `future.ai_agent` | `future.ai_agent`: not_started | 2026-12-19 |
| 41 | AI and agent observability is future scope. | agentguard/ | `future.ai_agent`; `README.md` line 26 | `future.ai_agent`: not_started | 2026-12-19 |
| 42 | Intended design: Elastic Agent integration, ECS normalisation, routing to Elastic, OpenSearch or SIEM. | agentguard/ | old site page only | not_started (design intent) | 2026-12-19 |
| 43 | Planned scope: browser AI, MCP tools, token and latency, sensitive data access. | agentguard/ | old site page only | not_started | 2026-12-19 |
| 44 | "Everything runs in your browser. Nothing you enter is sent anywhere." | otel-config-generator/ | Evidence: `assets/pages/otel-config-generator.js` has no fetch, XHR or storage calls | n/a (tool behaviour) | 2026-12-19 |
| 45 | "Secrets are never written into the file." | otel-config-generator/ | Evidence: `buildConfig` uses `${ENV_VAR}` placeholders | n/a (tool behaviour) | 2026-12-19 |
## 6. Open points for the owner

1. **Release wording conflict in the product repo.** `README.md` says the repository is not a production release. `docs/product/current-product-baseline.md` §14 and `docs/release/known-limitations.md` say v1.0.0 was released (v1.0.1 and v1.0.2 notes also exist), with a certified scope limited to one single-node Kind topology. The website follows the README status, as required by Requirement 3.5, and must not mention release versions or certified scope. If the owner wants to describe a released version, the README and ledger need to be reconciled first.
2. **Ledger dates.** The ledger header audit date is 2026-08-13, entries are dated between 2026-07-27 and 2026-12-15, and some are `pending`. Recheck rows against the ledger before each content change to a product page.
3. **No ledger entries** for the Integrations and Onboarding routes, and none list `/jobs` or `/lineage` as implemented (Jobs is `planned:/jobs`). Claims 15, 16, 18 and 19 rest on the README and baseline only, and use the nearest ledger state.
4. **Do not cite** ledger text such as "Hosted certification passed at S4" (seen on `pipeline.openlineage`, `streams.kafka`, `data.quality_drift` and others) as a site claim. Those entries are still `functional_unvalidated`, and the site must use that state.
5. **Home signal cards (claim 34).** The Volume card and parts of the Freshness card ("missed SLAs", "partition gaps") have no ledger evidence, and the cards use present-tense verbs ("Detect", "Catch"). Owner should confirm the wording or soften it to "implemented, not yet validated".
6. **AgentGuard link and open-source claim removed.** The old page linked to a GitHub repo and called AgentGuard open-source. Neither could be verified, so both were removed. Restore only if the owner confirms.
7. **DPE repo link and open-source claim.** `how-we-work/` links DPE to `https://github.com/Jagadeeshck/DataObs`, the same URL the old site used. Claim 31 says DataObs is proprietary (KJC InfoTech Limited) with publicly visible source. The owner must confirm that this is the DPE repo and that DPE is open source.
