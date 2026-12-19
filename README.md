# dataobs.co.uk

Public website for **DataObs** (https://www.dataobs.co.uk): an Elasticsearch-native data observability product, plus Elasticsearch and observability consultancy. Plain HTML, CSS and JavaScript with no build step, hosted on GitHub Pages.

## Offerings

- **DataObs product** (`product/`): Elasticsearch-native Data Observability and Data Streams Monitoring. Elasticsearch and Kibana are the system of record; OpenTelemetry and OpenLineage are the ingestion standards. Under active development, not a production release.
- **Elasticsearch consultancy** (`elasticsearch-consultancy/`): architecture, tuning, lifecycle and data stream design, upgrades, security and ingestion for Elasticsearch deployments.
- **Observability consultancy** (`observability-consultancy/`): observability strategy, OpenTelemetry instrumentation and collectors, Elastic pipelines, SLOs and alerting, and data observability for data platforms.

## Site structure

- `index.html`, `product/`, `elasticsearch-consultancy/`, `observability-consultancy/`, `contact/`, `privacy/`, `404.html`: pages.
- `assets/`: `site.css`, `site.js`, `favicon.svg`, `og-image.png`, `dataobs-mark.svg`.
- `robots.txt`, `sitemap.xml`, `CNAME`: crawler and hosting files.
- `docs/claims.md`: claims policy and the evidence register for statements made on the site.
- `scripts/lint-site.mjs`: site linter.
- `tests/`: unit tests (`node --test`).

## Preview locally

```sh
python3 -m http.server 8000
```

Open http://localhost:8000.

## Configure the lead endpoint

The enquiry form is `form#enquiry-form` in `contact/index.html`. Set its `data-endpoint` attribute to the URL that should receive form submissions. While the attribute is empty or unset, the form falls back to opening a `mailto:` message.

## Lint and test

```sh
node scripts/lint-site.mjs
node --test
```

Both run in CI before every deploy.

## Content guidelines

- Every factual or capability statement must be supported by an entry in `docs/claims.md`. Update it before changing claims in page copy.
- Stay accurate about maturity: the product is under active development. The linter flags "production-ready" and other unsupported marketing phrases.
- Do not add unverified claims, fake testimonials, or third-party logos without permission.
- All diagrams and visuals should be original first-party assets.

## Deployment

Pushes to `main` run `.github/workflows/pages.yml`, which runs the tests and linter, then publishes the site to GitHub Pages. `README.md`, `docs/`, `scripts/` and `tests/` are excluded from the published output. The custom domain is set in `CNAME` (`www.dataobs.co.uk`). Use feature branches and pull requests for updates.

## Licence and contributing

See `LICENSE` and `CONTRIBUTING.md`.
