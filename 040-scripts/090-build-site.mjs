/**
 * Builds the static website for presentmydiagrams.com into `dist-site/`.
 *
 * Purpose:
 *   Publishes a plain-language home page, short guides, the website's privacy and
 *   legal notices, and a byte-identical copy of the offline viewer at `/demo/`.
 *
 * Invariants:
 *   - Every link opens in a new tab and sends no referrer.
 *   - A page links to each destination once.
 *   - Pages stay readable with scripts disabled; `assets/site.js` adds theme toggle and copy buttons. Only videos load from another host, and only when a reader plays one.
 *   - Guide Markdown uses absolute site URLs, which the build makes root-relative.
 *
 * Usage: npm run build:site
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { MADE_WITH, TOOL_AUTHOR_URL } from './040-credits.mjs';
import { DIST_HTML, ROOT, assertFreshBuild, isCommand } from './060-project-files.mjs';
import DEMO from '../demo-video.config.mjs';

export const SITE_ORIGIN = 'https://presentmydiagrams.com';
export const SITE_DIR = path.join(ROOT, 'dist-site');
const SITE_SRC = path.join(ROOT, '050-site');
const GUIDES_SRC = path.join(SITE_SRC, '010-guides');
const ASSETS_SRC = path.join(SITE_SRC, '020-assets');
const PREVIEWS_SRC = path.join(SITE_SRC, '030-template-previews');
const DIAGRAMS_SRC = path.join(ROOT, '030-diagrams');
const SHOTS_SRC = path.join(ROOT, '010-docs', '010-assets');

/** Metadata for every reusable template page rendered under `/templates/<slug>/`. */
const TEMPLATE_META = {
  '030-c4-container': {
    slug: 'c4-container',
    category: 'Architecture',
    demoAddress: '030-c4-container/slide/1',
    seoTitle: 'Draw C4 container architecture diagrams with AI',
    h1: 'Draw C4 container diagrams with AI',
    seoDescription: 'Use AI to draw interactive C4 Level 2 container architecture diagrams with system boundaries, actors, and protocol labels in one offline HTML file.',
    summary: 'Level 2 runtime boundary separating people, external systems, owned containers, and protocol labels.',
    prompt: 'Use 030-c4-container as a template. Replace Status Dashboard with our Analytics Platform: React web app, Go API, Redis cache, and Postgres DB.',
  },
  '040-multi-az-vpc': {
    slug: 'multi-az-vpc',
    category: 'Cloud',
    demoAddress: '040-multi-az-vpc/slide/1',
    seoTitle: 'Draw Multi-AZ cloud VPC architecture diagrams with AI',
    h1: 'Draw Multi-AZ VPC diagrams with AI',
    seoDescription: 'Use AI to draw active-standby cloud VPC architecture diagrams across availability zones with subnet tiers, replication, and failover rules.',
    summary: 'Active-standby VPC spanning two availability zones with DMZ/private tiers, sync replication, and failover policy.',
    prompt: 'Adapt 040-multi-az-vpc for our production VPC (10.20.0.0/16) in eu-central-1a and eu-central-1b with RDS Postgres Multi-AZ.',
  },
  '050-multi-plane-cloud-app': {
    slug: 'multi-plane-cloud-app',
    category: 'System Flow',
    demoAddress: '050-multi-plane-cloud-app/slide/1',
    seoTitle: 'Draw multi-plane cloud system diagrams with AI',
    h1: 'Draw multi-plane cloud system diagrams with AI',
    seoDescription: 'Use AI to separate CI/CD build pipelines, live API requests, and async telemetry streams into clean horizontal planes.',
    summary: 'Separates CI/CD build pipelines, synchronous API traffic, and async telemetry enrichment into three horizontal bands.',
    prompt: 'Adapt 050-multi-plane-cloud-app for GitHub Actions deploys, Cloud Run API traffic, and Pub/Sub analytics streaming.',
  },
  '060-microservices-event-driven': {
    slug: 'microservices-event-driven',
    category: 'Microservices',
    demoAddress: '060-microservices-event-driven/slide/1',
    seoTitle: 'Draw event-driven microservices diagrams with AI',
    h1: 'Draw event-driven microservices diagrams with AI',
    seoDescription: 'Use AI to draw event-driven microservices architectures with async queues, database-per-service ownership, and observability boundaries.',
    summary: 'Async queue ingress, workflow fan-out, database-per-service stores, and a side Platform & Observability group.',
    prompt: 'Use 060-microservices-event-driven to map our checkout service: SQS queue, OrderOrchestrator, Inventory, Billing, and Shipping services.',
  },
  '070-dual-path-rag-pipeline': {
    slug: 'dual-path-rag-pipeline',
    category: 'AI / RAG',
    demoAddress: '070-dual-path-rag-pipeline/slide/1',
    seoTitle: 'Draw RAG and AI pipeline architecture diagrams with AI',
    h1: 'Draw RAG pipeline architecture diagrams with AI',
    seoDescription: 'Use AI to compare managed and custom RAG ingestion pipelines converging on multimodal retrieval in one interactive diagram.',
    summary: 'Compares managed ingestion (Path A) and custom indexing (Path B) converging on shared multimodal retrieval.',
    prompt: 'Adapt 070-dual-path-rag-pipeline to compare AWS Bedrock Knowledge Bases against a custom OpenSearch + Lambda ingestion pipeline.',
  },
  '080-orders-data-model': {
    slug: 'orders-data-model',
    category: 'Data Model',
    demoAddress: '080-orders-data-model/slide/1',
    seoTitle: 'Draw entity-relationship (ER) diagrams with AI',
    h1: 'Draw entity-relationship (ER) diagrams with AI',
    seoDescription: 'Use AI to draw interactive entity-relationship (ER) database diagrams with field-to-field primary and foreign key links and cascade rules.',
    summary: 'Entity-relationship schema connecting primary and foreign key ports directly with cascade policy rules.',
    prompt: 'Adapt 080-orders-data-model for our billing schema: accounts, subscriptions, invoices, and payment_events. Mark unknown types to confirm.',
  },
  '090-cross-functional-swimlane': {
    slug: 'cross-functional-swimlane',
    category: 'Process',
    demoAddress: '090-cross-functional-swimlane/slide/1',
    seoTitle: 'Draw cross-functional swimlane flowcharts with AI',
    h1: 'Draw cross-functional swimlane flowcharts with AI',
    seoDescription: 'Use AI to draw swimlane process flowcharts showing team ownership, approval gates, and rework loops without crossing lines.',
    summary: 'Four horizontal team lanes with decision gates, clear upward corridors, and a bottom rework loop.',
    prompt: 'Use 090-cross-functional-swimlane to map vendor onboarding across Requester, Procurement, Security, and Finance with a remediation loop.',
  },
  '100-release-promotion-policy': {
    slug: 'release-promotion-policy',
    category: 'Delivery',
    demoAddress: '100-release-promotion-policy/slide/1',
    seoTitle: 'Draw Git branching and release workflow diagrams with AI',
    h1: 'Draw Git branching and release workflow diagrams with AI',
    seoDescription: 'Use AI to draw release promotion policy diagrams with merge gates, hotfix paths, and dashed backport return flows.',
    summary: 'Six-card Git promotion state flow with merge gate buttons, hotfix path, and dashed backport return.',
    prompt: 'Adapt 100-release-promotion-policy for our trunk-based repo: main, canary, prod, hotfix branch, and required CI/QA gates.',
  },
  '110-presentation-slide-layouts': {
    slug: 'presentation-slide-layouts',
    category: 'Slides',
    demoAddress: '110-presentation-slide-layouts/slide/3/step/3',
    seoTitle: 'Build technical presentation slide decks with AI',
    h1: 'Build technical presentation slide decks with AI',
    seoDescription: 'Use AI to build interactive presentation slide decks featuring executive summaries, comparisons, split diagrams, reveals, and roadmaps.',
    summary: 'Five presentation slide layouts: summary, two-column comparison, stacked split flow, progressive reveal, and roadmap.',
    prompt: 'Copy Slides 1, 2, and 3 from 110-presentation-slide-layouts to build a 3-slide RFC deck comparing our caching options.',
  },
  '990-building-blocks': {
    slug: 'building-block-reference',
    category: 'Reference',
    demoAddress: '990-building-blocks/overview',
    seoTitle: 'Diagram building blocks: cards, tables, groups, and ports',
    h1: 'Diagram building blocks: cards, tables, groups, and ports',
    seoDescription: 'Explore every supported node kind, handle kind, edge kind, and semantic tone inside PresentMyDiagrams.',
    summary: 'Visual reference showing every supported node kind, handle kind, edge kind, and tone in one compact file.',
    prompt: 'Inspect 990-building-blocks before adding custom diagrams so every card, port, and animated edge follows the closed schema.',
  },
};

/** Published name of each viewer screenshot. Search engines read the file name. */
const SHOTS = {
  '010-start-here-slide.png': 'diagram-shown-as-slide.png',
  '020-start-here-overview.png': 'process-flowchart.png',
  '030-interactive-drawer.png': 'diagram-details-on-click.png',
  '040-edit-layout-and-search.png': 'search-and-move-boxes.png',
  '050-slide-walkthrough.png': 'slide-walkthrough-reveal.png',
  '060-dark-mode-vpc.png': 'cloud-architecture-diagram.png',
  '080-reveal-steps.png': 'step-by-step-reveal.png',
  '090-linked-diagram.png': 'entity-relationship-diagram.png',
  '110-building-blocks.png': 'diagram-building-blocks.png',
  '120-zoom-to-area.png': 'zoom-into-large-diagram.png',
};

// The publish script writes the upload addresses, so no page holds one that someone typed.
const VIDEOS_FILE = path.join(ROOT, '010-docs', '010-assets', '140-videos.json');
const POSTERS_SRC = path.join(SITE_SRC, '040-video-posters');

const AUTHOR_URL = TOOL_AUTHOR_URL;
const ISSUES_URL = `${MADE_WITH.repository}/issues`;

/** Published name of each committed asset. */
const ASSETS = {
  '010-favicon.svg': 'favicon.svg',
  '020-site.css': 'assets/site.css',
  '150-site.js': 'assets/site.js',
  '030-og-image.png': 'og-image.png',
  '040-apple-touch-icon.png': 'apple-touch-icon.png',
  '050-hero-light.png': 'assets/ai-diagram-presentation.png',
  '060-hero-dark.png': 'assets/ai-diagram-presentation-dark.png',
  // Browsers ask for this path on `/demo/`, because the offline viewer declares no icon.
  '070-favicon.ico': 'favicon.ico',
  // Close-ups for the home page: a few boxes each, so their text stays readable when small.
  '090-cloud-architecture.png': 'assets/cloud-architecture-example.png',
  '100-data-model.png': 'assets/data-model-example.png',
  '110-slide-deck.png': 'assets/slide-deck-example.png',
};

const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  // A GitHub attachment redirects to a signed address on Amazon S3, so both hosts need access.
  "media-src https://github.com https://*.s3.amazonaws.com",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Builds every anchor on the site, so no link can skip the new-tab and no-referrer rule. */
function link(href, label, className, current) {
  const cls = className ? ` class="${className}"` : '';
  const aria = current ? ' aria-current="page"' : '';
  return `<a${cls}${aria} href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
}

/** Draws one viewer screenshot with its caption. */
function figure(source, alt, caption) {
  const name = SHOTS[source];
  if (!name) throw new Error(`050-site: ${source} is not listed in SHOTS in 090-build-site.mjs.`);
  return `<figure><img class="shot" src="/assets/${name}" alt="${escapeHtml(alt)}" width="1280" height="720" loading="lazy" /><figcaption>${escapeHtml(caption)}</figcaption></figure>`;
}

/** Finds the committed still of a video. Its number only orders the folder. */
function poster(name) {
  const file = fs.readdirSync(POSTERS_SRC).find((entry) => entry.replace(/^\d{3}-/, '') === `${name}.jpg`);
  if (!file) throw new Error(`050-site: no still for ${name}. Run 040-scripts/140-copy-video-posters.mjs.`);
  return path.join(POSTERS_SRC, file);
}

/** Videos that some page plays, so the build copies only their stills. */
const played = new Set();

/** Draws one silent video that downloads nothing until the reader presses play. */
function video(name, caption) {
  const clip = DEMO.clips[name];
  const url = JSON.parse(fs.readFileSync(VIDEOS_FILE, 'utf8')).clips[name]?.url;
  if (!clip || !url) throw new Error(`050-site: no published video named ${name}. Check demo-video.config.mjs and 140-videos.json.`);
  played.add(name);
  return `<figure><video class="shot" controls muted playsinline preload="none" width="1280" height="720" poster="/assets/video-${name}.jpg" aria-label="${escapeHtml(clip.title)}" src="${escapeHtml(url)}"></video><figcaption>${escapeHtml(caption)}</figcaption></figure>`;
}

/** Parses inline Markdown bold, italic, code, and links. */
function renderInline(raw) {
  return escapeHtml(raw)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_m, label, url) =>
      link(url.startsWith(`${SITE_ORIGIN}/`) ? url.slice(SITE_ORIGIN.length) : url, label)
    )
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*]+)\*(?!\*)/g, '$1<em>$2</em>');
}

/**
 * Parses the small YAML frontmatter subset used by `050-site/010-guides/*.md`.
 *
 * @param {string} raw Full Markdown file text.
 * @returns {{ meta: object, body: string }} Parsed metadata and Markdown body.
 */
function parseFrontmatter(raw) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(raw);
  if (!match) throw new Error('Guide is missing YAML frontmatter.');
  const meta = {};
  for (const line of match[1].split(/\r?\n/)) {
    if (!line.trim()) continue;
    const kv = /^([a-z0-9_]+):\s*(.*)$/i.exec(line);
    if (!kv) throw new Error(`Unsupported frontmatter line: ${line}`);
    const [, key, value] = kv;
    meta[key] = key === 'order' ? Number(value) : value.trim();
  }
  return { meta, body: match[2].trim() };
}

/** Converts guide Markdown blocks (headings, lists, tables, code fences, paragraphs) to HTML. */
function renderMarkdown(markdown) {
  const lines = markdown.split(/\r?\n/);
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i += 1;
      continue;
    }
    if (/^```/.test(line)) {
      const buf = [];
      i += 1;
      while (i < lines.length && !/^```/.test(lines[i])) {
        buf.push(lines[i]);
        i += 1;
      }
      i += 1;
      out.push(`<pre><code>${escapeHtml(buf.join('\n'))}</code></pre>`);
      continue;
    }
    const image = /^!\[([^\]]+)\]\(([^\s)]+)\s+"([^"]+)"\)$/.exec(line);
    if (image) {
      out.push(figure(path.basename(image[2]), image[1], image[3]));
      i += 1;
      continue;
    }
    const clip = /^@video\(([a-z-]+) "([^"]+)"\)$/.exec(line);
    if (clip) {
      out.push(video(clip[1], clip[2]));
      i += 1;
      continue;
    }
    const heading = /^(#{2,4})\s+(.+)$/.exec(line);
    if (heading) {
      const level = heading[1].length;
      const text = heading[2].trim();
      const id = text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      out.push(`<h${level} id="${id}">${renderInline(text)}</h${level}>`);
      i += 1;
      continue;
    }
    if (line.startsWith('|')) {
      const rows = [];
      while (i < lines.length && lines[i].startsWith('|')) {
        rows.push(lines[i]);
        i += 1;
      }
      const parseRow = (r) => r.split('|').slice(1, -1).map((c) => c.trim());
      const headers = parseRow(rows[0]);
      const bodyRows = rows.slice(2).map(parseRow);
      out.push(
        `<div class="table-wrap"><table><thead><tr>${headers
          .map((h) => `<th>${renderInline(h)}</th>`)
          .join('')}</tr></thead><tbody>${bodyRows
          .map((row) => `<tr>${row.map((cell) => `<td>${renderInline(cell)}</td>`).join('')}</tr>`)
          .join('')}</tbody></table></div>`
      );
      continue;
    }
    if (/^-\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^-\s+/.test(lines[i])) {
        const parentText = lines[i].replace(/^-\s+/, '');
        i += 1;
        const children = [];
        // Support two-tier category anchors with indented single-thought child bullets.
        while (i < lines.length && /^[ \t]{2,}-\s+/.test(lines[i])) {
          children.push(`<li>${renderInline(lines[i].replace(/^[ \t]{2,}-\s+/, ''))}</li>`);
          i += 1;
        }
        items.push(`<li>${renderInline(parentText)}${children.length > 0 ? `<ul>${children.join('')}</ul>` : ''}</li>`);
      }
      out.push(`<ul>${items.join('')}</ul>`);
      continue;
    }
    if (/^\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i])) {
        items.push(`<li>${renderInline(lines[i].replace(/^\d+\.\s+/, ''))}</li>`);
        i += 1;
      }
      out.push(`<ol>${items.join('')}</ol>`);
      continue;
    }
    const para = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(```|#{2,4}\s|\||-\s|\d+\.\s)/.test(lines[i])
    ) {
      para.push(lines[i].trim());
      i += 1;
    }
    out.push(`<p>${renderInline(para.join(' '))}</p>`);
  }
  return out.join('\n');
}

/** Wraps page content in the shared head, header, and footer. */
function renderPage({ title, description, route, ogType = 'website', graph, body, noindex }) {
  // The home page shows its own GitHub button, so its header leaves the repository out.
  const guideNav = loadGuides()
    .filter((p) => p.nav)
    .map((p) => {
      const active = route === `/${p.slug}/`;
      return link(`/${p.slug}/`, escapeHtml(p.nav), active ? 'nav-active' : '', active);
    });
  const templatesActive = route.startsWith('/templates/');
  const nav = [
    link('/templates/', 'Templates', templatesActive ? 'nav-active' : '', templatesActive),
    ...guideNav,
  ];
  if (route !== '/') nav.push(link(MADE_WITH.repository, 'GitHub'));
  const canonical = `${SITE_ORIGIN}${route}`;
  const image = `${SITE_ORIGIN}/og-image.png`;
  const meta = (attr, key, value) => `<meta ${attr}="${key}" content="${escapeHtml(value)}" />`;
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta http-equiv="Content-Security-Policy" content="${CSP}" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="referrer" content="no-referrer" />
    <meta name="color-scheme" content="light dark" />
    <title>${escapeHtml(title)}</title>
    ${meta('name', 'description', description)}
    ${noindex ? meta('name', 'robots', 'noindex') : `<link rel="canonical" href="${canonical}" />`}
    <link rel="icon" href="/favicon.ico" sizes="32x32" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <link rel="stylesheet" href="/assets/site.css" />
    <script defer src="/assets/site.js"></script>
    ${meta('property', 'og:type', ogType)}
    ${meta('property', 'og:site_name', MADE_WITH.tool)}
    ${meta('property', 'og:url', canonical)}
    ${meta('property', 'og:title', title)}
    ${meta('property', 'og:description', description)}
    ${meta('property', 'og:image', image)}
    ${meta('name', 'twitter:card', 'summary_large_image')}
    <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })}</script>
  </head>
  <body>
    <header class="wrap site-header">
      ${link('/', `<img src="/favicon.svg" alt="" width="28" height="28" /> ${MADE_WITH.tool}`, 'brand')}
      <nav aria-label="Main">${nav.join('')}</nav>
    </header>
    <main class="wrap">
      ${body}
    </main>
    <footer class="wrap site-footer">
      <span>Made by ${link(AUTHOR_URL, escapeHtml(MADE_WITH.creator))}</span>
      <span class="footer-links">${link('/privacy/', 'Privacy notice')}${link('/legal/', 'Legal notice')}</span>
    </footer>
  </body>
</html>
`;
}

/** Loads and parses every numbered guide in `050-site/010-guides/`. */
export function loadGuides() {
  return fs
    .readdirSync(GUIDES_SRC)
    .filter((f) => /^\d{3}-.*\.md$/.test(f))
    .map((file) => {
      const { meta, body } = parseFrontmatter(fs.readFileSync(path.join(GUIDES_SRC, file), 'utf8'));
      return { file, ...meta, body, html: renderMarkdown(body) };
    })
    .sort((a, b) => a.order - b.order);
}

/** Loads all reusable templates (`030`–`990`) directly from `030-diagrams/*.json`. */
export function loadTemplates() {
  return Object.entries(TEMPLATE_META).map(([id, meta]) => {
    const file = `${id}.json`;
    const doc = JSON.parse(fs.readFileSync(path.join(DIAGRAMS_SRC, file), 'utf8'));
    const guideNode = doc.nodes.find((n) => n.id === 'template-guide');
    const rules = guideNode
      ? [...(guideNode.items ?? []), ...(guideNode.details ?? [])]
      : [
          'Includes all five node kinds: baseCard, databaseSchema, placeholder, labeledGroup, and textCard.',
          'Includes all three handle kinds (base, labeled, button) and all four edge kinds.',
          'Keep this reference file when deleting sample diagrams so AI agents have a live contract example.',
        ];
    return {
      id,
      file,
      ...meta,
      title: doc.title,
      subtitle: doc.subtitle || meta.summary,
      slidesCount: doc.slides?.length ?? 0,
      nodesCount: doc.nodes.filter((n) => n.id !== 'template-guide').length,
      edgesCount: doc.edges.length,
      rules,
    };
  });
}

function templateGrid(templates) {
  return `<div id="all-templates" class="template-grid">${templates
    .map(
      (t) => `<article class="template-card">
        <img class="template-thumb" src="/assets/templates/${escapeHtml(t.slug)}.png" alt="${escapeHtml(t.title)} diagram preview" width="1280" height="720" loading="lazy" />
        <div class="template-body">
          <span class="template-tag">${escapeHtml(t.category)}</span>
          <h2>${escapeHtml(t.title)}</h2>
          <p>${escapeHtml(t.summary)}</p>
          <div class="template-actions">
            ${link(`/templates/${t.slug}/`, 'Template guide', 'template-link')}
            ${link(`/demo/#/${t.demoAddress}`, 'Open in demo', 'template-link secondary')}
          </div>
        </div>
      </article>`
    )
    .join('')}</div>`;
}

function templatesIndexBody(templates) {
  return `
    <article class="article-wide">
      <h1>Diagram and slide templates</h1>
      <p class="lead">Every template ships inside the offline viewer. Open one in the live demo, then copy its prompt so your AI assistant adapts it to your system.</p>
      ${templateGrid(templates)}
    </article>`;
}

function templateDetailBody(template, allTemplates) {
  const related = allTemplates.filter((t) => t.id !== template.id).slice(0, 4);
  return `
    <article class="article">
      <p class="template-tag">${escapeHtml(template.category)}</p>
      <h1>${escapeHtml(template.h1)}</h1>
      <p class="lead">${escapeHtml(template.seoDescription)}</p>
      <p>${link(`/demo/#/${template.demoAddress}`, 'Open in live demo', 'button')}</p>
      <figure>
        <img class="shot" src="/assets/templates/${escapeHtml(template.slug)}.png" alt="${escapeHtml(template.h1)} preview in PresentMyDiagrams" width="1280" height="720" />
        <figcaption>${escapeHtml(template.subtitle)}</figcaption>
      </figure>
      <h2>Prompt to adapt this template</h2>
      <pre class="prompt-block"><code>${escapeHtml(template.prompt)}</code></pre>
      <h2>Design and layout rules</h2>
      <ul class="points">${template.rules.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}</ul>
      <h2>Structure at a glance</h2>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Property</th><th>Value</th></tr></thead>
          <tbody>
            <tr><td>Slides</td><td>${template.slidesCount > 0 ? template.slidesCount : 'Overview canvas'}</td></tr>
            <tr><td>Cards and groups</td><td>${template.nodesCount}</td></tr>
            <tr><td>Connections</td><td>${template.edgesCount}</td></tr>
            <tr><td>Source file</td><td><code>030-diagrams/${escapeHtml(template.file)}</code></td></tr>
          </tbody>
        </table>
      </div>
    </article>
    <section class="narrow">
      <h2>More templates</h2>
      <ul class="guide-list">${related
        .map((r) => `<li>${link(`/templates/${r.slug}/`, escapeHtml(r.h1))}<span>${escapeHtml(r.summary)}</span></li>`)
        .join('')}</ul>
    </section>`;
}

function guideList(guides) {
  return `<ul class="guide-list">${guides
    .map((g) => `<li>${link(`/${g.slug}/`, escapeHtml(g.h1))}<span>${escapeHtml(g.description)}</span></li>`)
    .join('')}</ul>`;
}

const HOME_FEATURES = [
  ['Ask in plain words', 'Claude Code, Codex, or Cursor draws the diagram and updates it when things change.'],
  ['Present the same picture', 'Turn it into slides that move around the diagram. No screenshots to paste.'],
  ['Reveal step by step', 'Show one box at a time so your audience follows you.'],
  ['Click for details', 'Keep the picture simple and put explanations behind boxes and lines.'],
  ['Go deeper', 'Open a second diagram from any box, then return to the same slide.'],
  ['Tidy without dragging', 'Boxes are arranged for you. Pin the ones you want to place yourself.'],
  ['Works offline', 'Everything is one file. No server, account, or upload.'],
  ['Share or print', 'Send the file, or export a PDF with one page per slide.'],
];

/** Templates on the home page, named by the job a visitor has, with a readable close-up for the first three. */
const HOME_TEMPLATES = [
  ['040-multi-az-vpc', 'Show where your system runs', 'cloud-architecture-example.png'],
  ['080-orders-data-model', 'Explain how your data fits together', 'data-model-example.png'],
  ['110-presentation-slide-layouts', 'Pitch a proposal as slides', 'slide-deck-example.png'],
  ['030-c4-container', 'Draw how your app is built'],
  ['090-cross-functional-swimlane', 'Map a process across teams'],
  ['070-dual-path-rag-pipeline', 'Compare two ways to do something'],
  ['060-microservices-event-driven', 'Show services that pass messages'],
  ['050-multi-plane-cloud-app', 'Separate releases, requests, and data'],
  ['100-release-promotion-policy', 'Write down how changes get released'],
];

/** The loop a visitor follows: a number, what to do, what to say, and the video that shows it. */
const HOME_STEPS = [
  ['Ask', 'Start from a ready template or describe your system in any language. No shapes to drag.', 'Draw how our checkout works.', 'pick-a-template', 'Open any of the 10 bundled templates and return in one click.'],
  ['Change', 'When systems change, describe the difference. The diagram updates, lays out, and checks zero overlaps.', 'Add a Loyalty Program card connected to API Service.', 'ai-update', 'A new card appears, connected and ready to inspect.'],
  ['Present', 'The same live diagram becomes your slide deck. Reveal one piece at a time without screenshots.', 'Make slides that walk new hires through checkout.', 'present-and-reveal', 'Reveal steps, jump slides, check Overview, and resume.'],
];

const HOME_USES = [
  ['drill-and-zoom', 'Drill deeper and box-zoom', 'Open linked sub-diagrams without crowding one canvas, zoom with a right-drag box, and return to your slide.'],
  ['line-details', 'Keep pictures clean', 'Put policy rules behind clicks and hover any card in Overview to highlight its neighbors.'],
  ['find-a-card', 'Search and map big systems', 'Type any card name to jump straight to it and toggle the small map when zoomed in.'],
  ['pin-positions', 'Lock manual tweaks', 'Drag any card where you want it, copy coordinates, and paste them to your AI assistant.'],
];

const HOME_QUESTIONS = [
  ['Is it really free?', 'Yes. PresentMyDiagrams uses the MIT license for personal and work use. Your AI assistant may charge its own fee.'],
  ['What do I need?', 'Node.js 22.12 or newer and an AI coding assistant such as Claude Code, Codex, or Cursor.'],
  ['Where do my diagrams go?', 'Nowhere unless you move them. Diagrams stay on your computer or internal enterprise servers as Git-versioned JSON and one offline HTML file. A cloud AI assistant still sends what it reads to its provider.'],
  ['Can it generate diagrams in other languages?', 'Yes. Prompt in English, German, French, Spanish, Japanese, or any language, and ask your assistant to create or translate diagrams and slides into that language.'],
  ['What tools pair well alongside it?', 'Use Excalidraw for freehand sketching and sticky notes, draw.io for cloud vendor icon packs, and Mermaid for tiny inline charts inside GitHub READMEs. PresentMyDiagrams prints landscape PDFs locally.'],
  ['Can I use it inside an existing repository?', 'Yes. Run npm install -D present-my-diagrams, npx pmd init ./diagrams, then layout, check, and build with --dir ./diagrams. No token is required.'],
];

function homeBody(guides, templates) {
  const template = (id) => templates.find((t) => t.id === id);
  const card = ([id, job, closeUp]) => {
    const t = template(id);
    const image = closeUp ? `/assets/${closeUp}` : `/assets/templates/${t.slug}.png`;
    return `<li class="pick${closeUp ? ' pick-lead' : ''}">
      <div class="pick-shot"><img src="${image}" alt="${escapeHtml(t.title)} template" width="1280" height="${closeUp ? 853 : 720}" /></div>
      <h3>${escapeHtml(job)}</h3>
      <p>${link(`/demo/#/${t.demoAddress}`, 'Try it now', 'pick-try')} ${link(`/templates/${t.slug}/`, 'Copy the prompt')}</p>
    </li>`;
  };
  const alreadyLinkedSlugs = new Set(['enterprise', 'security', 'vs-drawio', 'vs-mermaid', 'compare', 'offline-html-diagrams', 'diagram-to-pdf', 'get-started']);
  const remainingGuides = guides.filter((g) => !g.nav && !alreadyLinkedSlugs.has(g.slug));
  return `
    <section class="hero hero-home">
      <div>
        <p class="eyebrow">Free · MIT License · Offline HTML</p>
        <h1>Say it. Your AI draws it. You present it.</h1>
        <p class="lead">Describe a system or process in any language (English, German, French, Spanish, Japanese, and more) to Claude Code, Codex, or Cursor. Get clickable diagrams and live slides in one private HTML file.</p>
        <p class="actions">${link('/demo/', 'Try the live demo', 'button')}${link(MADE_WITH.repository, 'Get it free on GitHub', 'button secondary')}</p>
        <p class="sub-note">Runs in your browser. Zero install, zero account, zero tracking.</p>
      </div>
      <figure class="ask">
        <p class="bubble"><span>You tell your AI assistant</span>“Make a slide that shows where checkout gets stuck.”</p>
        <img class="shot" src="/assets/slide-deck-example.png" width="1280" height="853" alt="A live slide with a three-step checkout flow and its key takeaways" />
      </figure>
    </section>

    <ul class="trust">
      <li><strong>Free forever (MIT)</strong>Use it personally or at work with zero fees or accounts.</li>
      <li><strong>Git-native and enterprise ready</strong>Plain-text JSON beside your code. Diff in PRs and host internally.</li>
      <li><strong>Multilingual and offline</strong>Prompt in any language. Ships inside one offline <code>dist/index.html</code>.</li>
    </ul>

    <section class="narrow">
      <h2>See the full loop in 60 seconds</h2>
      ${video('hero', 'Say it. Your AI draws it. You present it: interactive diagram, step-by-step slides, 10 templates, and offline MIT viewer.')}
    </section>

    <section class="narrow">
      <h2>Why manual drawing and static AI images break down</h2>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Approach</th><th>Where it breaks</th><th>PresentMyDiagrams</th></tr></thead>
          <tbody>
            <tr><td>Drag-and-drop tools (${link('/vs-drawio/', 'compare draw.io')})</td><td>You place every box and reconnect arrows whenever systems change.</td><td>Your AI edits JSON, runs offline layout, and checks zero overlaps.</td></tr>
            <tr><td>Static AI images (${link('/vs-mermaid/', 'compare Mermaid')})</td><td>Flat pictures you cannot click, search, drill into, or present step by step.</td><td>Interactive canvas with detail drawers, search, box zoom, links, and live slides.</td></tr>
            <tr><td>Full tool matrix</td><td>Different teams need whiteboards, vendor icons, or Markdown embeds.</td><td>Open Compare in the top bar for all five tools.</td></tr>
          </tbody>
        </table>
      </div>
    </section>

    <section>
      <h2>Ask, change, and present from one source</h2>
      <ol class="flow">${HOME_STEPS.map(
        ([name, text, say, clip, caption], i) => `<li>
          <div><p class="flow-number">${i + 1}</p><h3>${name}</h3><p>${text}</p><p class="bubble"><span>You say</span>“${say}”</p></div>
          ${video(clip, caption)}
        </li>`
      ).join('')}</ol>
    </section>

    <section>
      <h2>Explore without cluttering the canvas</h2>
      <ul class="uses">${HOME_USES.map(([clip, heading, text]) => `<li><h3>${heading}</h3><p>${text}</p>${video(clip, DEMO.clips[clip].outcome)}</li>`).join('')}</ul>
    </section>

    <section>
      <h2>Pick a template by what you need to explain</h2>
      <p class="sub">Every template opens in the live demo with a copyable AI prompt. Open Templates in the top bar to browse all 10.</p>
      <ul class="picks">${HOME_TEMPLATES.map(card).join('')}</ul>
    </section>

    <section class="band">
      <h2>Built for privacy, enterprise, and Git</h2>
      <div class="private">
        <div><h3>Privacy and enterprise ready</h3><p>Zero vendor servers, accounts, or uploads. Host ${link('/offline-html-diagrams/', 'offline HTML files')} on intranets, SharePoint, or air-gapped networks. Pair with local or approved AI models. ${link('/enterprise/', 'Check it for company use')}, or see ${link('/security/', 'how it is secured and tested')}.</p></div>
        <div><h3>Git-native version control</h3><p>Each diagram is plain-text JSON. Keep it beside your code, diff changes in pull requests, and roll back cleanly.</p></div>
        <div><h3>Multilingual and printable</h3><p>Create or translate decks in any language. Print one landscape page per slide with ${link('/diagram-to-pdf/', 'local PDF export')}.</p></div>
      </div>
    </section>

    <section class="narrow" id="quickstart">
      <h2>Start in 60 seconds</h2>
      <p>Install <strong>Node.js 22.12 or newer</strong> and open Claude Code, Codex, or Cursor.</p>
      <h3>Inside any repository (recommended)</h3>
      <p>Installs from public npm with zero account or access token. Open Get started in the top bar for the folder layout, prompts, upgrades, and PDF export.</p>
      <pre><code>npm install -D present-my-diagrams
npx pmd init ./diagrams
npx pmd layout --dir ./diagrams
npx pmd check --dir ./diagrams
npx pmd build --dir ./diagrams</code></pre>
      <h3>No terminal? Ask your AI assistant</h3>
      <pre class="prompt-block"><code>Install present-my-diagrams as a dev dependency, run npx pmd init ./diagrams and npx pmd build --dir ./diagrams, and tell me when diagrams/dist/index.html is ready.</code></pre>
      <h3>Clone the source repository</h3>
      <pre><code>git clone ${MADE_WITH.repository}.git
cd present-my-diagrams
npm install
npm run build</code></pre>
    </section>

    <section class="narrow">
      <h2>Scope, tool fit, and common questions</h2>
      <dl class="questions">${HOME_QUESTIONS.map(([q, a]) => `<dt>${q}</dt><dd>${a}</dd>`).join('')}</dl>
      <p class="links">${link(`${MADE_WITH.repository}/blob/main/010-docs/030-user-guide.md`, 'Read the full user guide')}${link(ISSUES_URL, 'Open an issue on GitHub')}${link(`${MADE_WITH.repository}/blob/main/LICENSE`, 'MIT license')}</p>
    </section>

    <section class="narrow">
      <h2>More guides</h2>
      ${guideList(remainingGuides)}
    </section>`;
}

/**
 * The notices describe this website, and the license covers the software. They name no person,
 * and a GitHub issue is the only contact.
 */
function noticePages() {
  const questions = `<h2>Questions</h2>
        <p>For any question about this notice or this website, please ${link(ISSUES_URL, 'open an issue on GitHub')}. Issues are public, so please do not include personal information.</p>`;
  return [
    {
      slug: 'privacy',
      h1: 'Privacy Notice',
      description: 'How presentmydiagrams.com handles information about its visitors.',
      html: `
        <p>This Privacy Notice applies to the website presentmydiagrams.com, including its demonstration page.</p>
        <h2>Information we collect</h2>
        <p>This website does not collect, store, or sell personal information. It offers no user accounts or forms, and it uses no cookies, analytics, advertising, or tracking technologies.</p>
        <h2>Hosting provider</h2>
        <p>Cloudflare, Inc. hosts this website and provides domain name services for it. As the hosting and network provider, Cloudflare may process technical information, including visitors' IP addresses, to deliver and secure this website. Such information may be processed in the United States and other countries. Cloudflare's handling of it is governed by the ${link('https://www.cloudflare.com/privacypolicy/', 'Cloudflare Privacy Policy')}.</p>
        <h2>Preferences stored on your device</h2>
        <p>The demonstration page may store your display preferences in your own browser. These preferences are not transmitted to us or to any other party.</p>
        <h2>Videos</h2>
        <p>Videos on this website are delivered by GitHub and its storage provider, Amazon Web Services. Your browser contacts them only when you play a video, and they then receive your IP address.</p>
        <h2>Third-party websites</h2>
        <p>This website contains links to third-party websites. Their privacy practices are governed by their own policies, for which this website accepts no responsibility.</p>
        <h2>Changes to this notice</h2>
        <p>This notice may be amended from time to time. The version published on this page applies.</p>
        ${questions}`,
    },
    {
      slug: 'legal',
      h1: 'Legal Notice',
      description: 'Terms that apply to the use of presentmydiagrams.com and its content.',
      html: `
        <p>By using presentmydiagrams.com, you accept the terms of this Legal Notice.</p>
        <h2>Nature of this website</h2>
        <p>This is a non-commercial website that describes a free, open-source project. It carries no advertising, sponsorships, affiliate links, or paid services.</p>
        <h2>No warranty</h2>
        <p>The content of this website is provided "as is", without warranty of any kind as to its accuracy, completeness, or currency. It does not constitute professional advice. The website may be changed or withdrawn at any time without notice.</p>
        <h2>Limitation of liability</h2>
        <p>To the fullest extent permitted by law, no liability is accepted for any loss or damage arising from the use of this website or reliance on its content.</p>
        <h2>Third-party websites</h2>
        <p>Links to third-party websites are provided for convenience. Their owners are solely responsible for their content.</p>
        <h2>Intellectual property</h2>
        <p>The text, images, and source code of this website are made available under the ${link(`${MADE_WITH.repository}/blob/main/LICENSE`, 'MIT License')}, which also sets out the terms that apply to the software. Other product names and trademarks belong to their respective owners, and no affiliation or endorsement is implied.</p>
        ${questions}`,
    },
  ];
}

/**
 * Returns the date of the last commit that changed any of the files, or null without Git history.
 * A wrong date misleads crawlers, so the sitemap leaves it out instead of guessing.
 */
function lastChanged(files) {
  try {
    const date = execFileSync('git', ['log', '-1', '--format=%cs', '--', ...files], { cwd: ROOT, encoding: 'utf8' });
    return date.trim() || null;
  } catch {
    return null;
  }
}

/**
 * Generates the website and copies the offline viewer into `dist-site/demo/`.
 *
 * @returns {{ routes: string[] }} Canonical routes listed in the sitemap.
 */
export function buildSite() {
  assertFreshBuild();
  fs.rmSync(SITE_DIR, { recursive: true, force: true });
  const write = (rel, content) => {
    const file = path.join(SITE_DIR, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
  };

  write('demo/index.html', fs.readFileSync(DIST_HTML));
  for (const [source, target] of Object.entries(ASSETS)) {
    write(target, fs.readFileSync(path.join(ASSETS_SRC, source)));
  }

  const guides = loadGuides();
  const templates = loadTemplates();
  for (const [source, name] of Object.entries(SHOTS)) {
    write(`assets/${name}`, fs.readFileSync(path.join(SHOTS_SRC, source)));
  }
  for (const t of templates) {
    write(`assets/templates/${t.slug}.png`, fs.readFileSync(path.join(PREVIEWS_SRC, `${t.id}.png`)));
  }

  const author = { '@type': 'Person', name: MADE_WITH.creator, url: AUTHOR_URL };
  const homeDescription =
    'Free, MIT-licensed tool for AI diagrams and slides. Describe your system in any language; get Git-versioned JSON and one offline HTML file.';

  write(
    'index.html',
    renderPage({
      title: 'Offline AI diagram and slide tool | PresentMyDiagrams',
      description: homeDescription,
      route: '/',
      graph: [
        { '@type': 'WebSite', name: MADE_WITH.tool, url: `${SITE_ORIGIN}/` },
        {
          '@type': 'SoftwareApplication',
          name: MADE_WITH.tool,
          url: `${SITE_ORIGIN}/`,
          description: homeDescription,
          applicationCategory: 'DeveloperApplication',
          operatingSystem: 'Windows, macOS, Linux',
          license: 'https://opensource.org/licenses/MIT',
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
          screenshot: `${SITE_ORIGIN}/assets/ai-diagram-presentation.png`,
          author,
        },
      ],
      body: homeBody(guides, templates),
    })
  );

  write(
    'templates/index.html',
    renderPage({
      title: `Diagram and slide templates | ${MADE_WITH.tool}`,
      description: 'Browse all 10 reusable diagram, cloud, AI, data model, workflow, and presentation slide templates included in PresentMyDiagrams.',
      route: '/templates/',
      graph: [
        { '@type': 'CollectionPage', name: 'Diagram and slide templates', url: `${SITE_ORIGIN}/templates/` },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
            { '@type': 'ListItem', position: 2, name: 'Templates', item: `${SITE_ORIGIN}/templates/` },
          ],
        },
      ],
      body: templatesIndexBody(templates),
    })
  );

  for (const t of templates) {
    const url = `${SITE_ORIGIN}/templates/${t.slug}/`;
    write(
      `templates/${t.slug}/index.html`,
      renderPage({
        title: `${t.seoTitle} | ${MADE_WITH.tool}`,
        description: t.seoDescription,
        route: `/templates/${t.slug}/`,
        ogType: 'article',
        graph: [
          { '@type': 'TechArticle', headline: t.h1, description: t.seoDescription, url, author },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
              { '@type': 'ListItem', position: 2, name: 'Templates', item: `${SITE_ORIGIN}/templates/` },
              { '@type': 'ListItem', position: 3, name: t.title, item: url },
            ],
          },
        ],
        body: templateDetailBody(t, templates),
      })
    );
  }

  for (const guide of guides) {
    const url = `${SITE_ORIGIN}/${guide.slug}/`;
    write(
      `${guide.slug}/index.html`,
      renderPage({
        title: guide.title,
        description: guide.description,
        route: `/${guide.slug}/`,
        ogType: 'article',
        graph: [
          { '@type': 'TechArticle', headline: guide.h1, description: guide.description, url, author },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
              { '@type': 'ListItem', position: 2, name: guide.h1, item: url },
            ],
          },
        ],
        body: `
          <article class="article">
            <h1>${escapeHtml(guide.h1)}</h1>
            <p class="lead">${escapeHtml(guide.lead)}</p>
            ${guide.html}
            <p>${link('/demo/', 'Try the demo', 'button')}</p>
          </article>
          <section>
            <h2>Guides</h2>
            ${guideList(guides.filter((other) => other !== guide && !other.nav))}
          </section>`,
      })
    );
  }

  const notices = noticePages();
  for (const page of notices) {
    const url = `${SITE_ORIGIN}/${page.slug}/`;
    write(
      `${page.slug}/index.html`,
      renderPage({
        title: `${page.h1} | ${MADE_WITH.tool}`,
        description: page.description,
        route: `/${page.slug}/`,
        graph: [{ '@type': 'WebPage', name: page.h1, description: page.description, url }],
        body: `<article class="article"><h1>${page.h1}</h1>${page.html}</article>`,
      })
    );
  }

  write(
    '404.html',
    renderPage({
      title: `Page not found | ${MADE_WITH.tool}`,
      description: 'This page does not exist.',
      route: '/404.html',
      noindex: true,
      graph: [{ '@type': 'WebPage', name: 'Page not found' }],
      body: '<article class="article"><h1>Page not found</h1><p>Select the name at the top to go to the home page.</p></article>',
    })
  );

  const script = '040-scripts/090-build-site.mjs';
  const pages = [
    ['/', [script, '050-site']],
    ['/demo/', ['020-app', '030-diagrams', 'index.html']],
    ['/templates/', [script, '030-diagrams', '050-site/030-template-previews']],
    ...templates.map((t) => [`/templates/${t.slug}/`, [`030-diagrams/${t.file}`]]),
    ...guides.map((g) => [`/${g.slug}/`, [`050-site/010-guides/${g.file}`]]),
    ...notices.map((n) => [`/${n.slug}/`, [script]]),
  ];
  const routes = pages.map(([route]) => `${SITE_ORIGIN}${route}`);
  write(
    'sitemap.xml',
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages
  .map(([route, files]) => {
    const date = lastChanged(files);
    return `  <url><loc>${SITE_ORIGIN}${route}</loc>${date ? `<lastmod>${date}</lastmod>` : ''}</url>`;
  })
  .join('\n')}
</urlset>
`
  );
  write(
    'robots.txt',
    `User-agent: *\nAllow: /\nContent-Signal: search=yes, ai-input=yes, ai-train=yes\n\nSitemap: ${SITE_ORIGIN}/sitemap.xml\n`
  );
  // Plain-text copies for AI agents: a short index, and one file with the text of every page.
  for (const name of played) write(`assets/video-${name}.jpg`, fs.readFileSync(poster(name)));
  const list = (entries) => entries.map((g) => `- [${g.h1}](${SITE_ORIGIN}/${g.slug}/): ${g.description}`).join('\n');
  const raw = `${MADE_WITH.repository.replace('github.com', 'raw.githubusercontent.com')}/main`;
  const templateList = templates.map((t) => `- [${t.h1}](${SITE_ORIGIN}/templates/${t.slug}/): ${t.seoDescription}`).join('\n');
  write(
    'llms.txt',
    `# ${MADE_WITH.tool}

> ${homeDescription}

## Pages

- [Diagram and slide templates](${SITE_ORIGIN}/templates/): All 10 bundled templates with live demo links and AI prompts.
${list(guides.filter((g) => g.nav))}

## Templates

${templateList}

## Guides

${list(guides.filter((g) => !g.nav))}

## Full text and source

- [Text of every page in one file](${SITE_ORIGIN}/llms-full.txt)
- [README](${raw}/README.md)
- [User guide](${raw}/010-docs/030-user-guide.md)
- [Rules for AI agents that create diagrams](${raw}/030-diagrams/AGENTS.md)
- [Source code, MIT license](${MADE_WITH.repository})
- [Live demo](${SITE_ORIGIN}/demo/): needs JavaScript.
`
  );
  // Pictures become their description, because a text reader cannot see them.
  const plain = (body) => body.replace(/^@video\([a-z-]+ "([^"]+)"\)$/gm, 'Video: $1').replace(/^!\[([^\]]+)\]\([^)]*\)$/gm, 'Picture: $1.');
  write(
    'llms-full.txt',
    [
      `# ${MADE_WITH.tool}\n\n${homeDescription}`,
      `## Features\n\n${HOME_FEATURES.map(([h, t]) => `- ${h}: ${t}`).join('\n')}`,
      `## Common questions\n\n${HOME_QUESTIONS.map(([q, a]) => `${q}\n${a}`).join('\n\n')}`,
      `# Diagram and slide templates\n\nURL: ${SITE_ORIGIN}/templates/\n\n${templates.map((t) => `## ${t.h1}\nURL: ${SITE_ORIGIN}/templates/${t.slug}/\n${t.seoDescription}\nPrompt: ${t.prompt}\n${t.rules.map((r) => `- ${r}`).join('\n')}`).join('\n\n')}`,
      ...guides.map((g) => `# ${g.h1}\n\nURL: ${SITE_ORIGIN}/${g.slug}/\n\n${g.lead}\n\n${plain(g.body)}`),
    ].join('\n\n') + '\n'
  );
  // RFC 9116 tells researchers where to report a flaw, and requires an expiry date.
  // Each deployment moves the date a year ahead.
  const expires = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();
  write(
    '.well-known/security.txt',
    `Contact: ${MADE_WITH.repository}/security/advisories/new\nExpires: ${expires}\nPolicy: ${MADE_WITH.repository}/blob/main/.github/SECURITY.md\nPreferred-Languages: en, de\nCanonical: ${SITE_ORIGIN}/.well-known/security.txt\n`
  );
  // Cloudflare Workers Static Assets reads `_headers` from the asset directory.
  // The space after `!` is mandatory to detach the earlier rule on `/demo/*`.
  write(
    '_headers',
    `/*
  Link: </robots.txt>; rel="service-doc"; type="text/plain"
  Link: </sitemap.xml>; rel="sitemap"; type="application/xml"
  Link: </llms.txt>; rel="service-doc"; type="text/markdown"
  Content-Signal: search=yes, ai-input=yes, ai-train=yes
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  X-Frame-Options: DENY
  X-Content-Type-Options: nosniff
  Cross-Origin-Opener-Policy: same-origin
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
  Content-Security-Policy: ${CSP}; frame-ancestors 'none'

/demo/*
  ! Content-Security-Policy
  Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
`
  );
  return { routes };
}

if (isCommand(import.meta.url)) {
  const { routes } = buildSite();
  console.log(`Built dist-site/ with ${routes.length} routes and demo/index.html.`);
}
