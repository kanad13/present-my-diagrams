/**
 * Builds the static website for presentmydiagrams.com into `dist-site/`.
 *
 * Purpose:
 *   Publishes a plain-language home page, short guides, one page per example, the
 *   website's privacy and legal notices, and a byte-identical copy of the offline
 *   viewer at `/demo/`.
 *
 * Invariants:
 *   - Every link opens in a new tab and sends no referrer.
 *   - A page links to each destination once.
 *   - Every sentence that a reader copies runs the command of the published package.
 *   - Pages stay readable with scripts disabled; `assets/site.js` adds theme toggle and copy buttons. Only videos load from another host, and only when a reader plays one.
 *   - Guide Markdown uses absolute site URLs, which the build makes root-relative.
 *
 * Usage: npm run build:site
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { MADE_WITH, TOOL_AUTHOR_URL } from './040-credits.mjs';
import { BRAND_ICON, DIST_HTML, ROOT, START_SENTENCE, USER_COMMAND, assertFreshBuild, isCommand } from './060-project-files.mjs';
import DEMO from '../demo-video.config.mjs';

export const SITE_ORIGIN = 'https://presentmydiagrams.com';
export const SITE_DIR = path.join(ROOT, 'dist-site');
const SITE_SRC = path.join(ROOT, '050-site');
const GUIDES_SRC = path.join(SITE_SRC, '010-guides');
const ASSETS_SRC = path.join(SITE_SRC, '020-assets');
const PREVIEWS_SRC = path.join(SITE_SRC, '030-example-previews');
const DIAGRAMS_SRC = path.join(ROOT, '030-diagrams');
const SHOTS_SRC = path.join(ROOT, '010-docs', '010-assets');

/** Metadata for every example page under `/examples/<slug>/`. `prompt` completes the sentence that a reader copies. */
const EXAMPLE_META = {
  '030-c4-container': {
    slug: 'c4-container',
    category: 'Architecture',
    demoAddress: '030-c4-container/slide/1',
    seoTitle: 'Draw C4 container architecture diagrams with AI',
    h1: 'Draw C4 container diagrams with AI',
    seoDescription: 'Use AI to draw interactive C4 Level 2 container architecture diagrams with system boundaries, actors, and protocol labels in one offline HTML file.',
    summary: 'Level 2 runtime boundary separating people, external systems, owned containers, and protocol labels.',
    prompt: 'draw our analytics platform: a React web app, a Go API, a Redis cache, and a Postgres database',
  },
  '040-multi-az-vpc': {
    slug: 'multi-az-vpc',
    category: 'Cloud',
    demoAddress: '040-multi-az-vpc/slide/1',
    seoTitle: 'Draw Multi-AZ cloud VPC architecture diagrams with AI',
    h1: 'Draw Multi-AZ VPC diagrams with AI',
    seoDescription: 'Use AI to draw active-standby cloud VPC architecture diagrams across availability zones with subnet tiers, replication, and failover rules.',
    summary: 'Active-standby VPC spanning two availability zones with DMZ/private tiers, sync replication, and failover policy.',
    prompt: 'draw our production VPC (10.20.0.0/16) in eu-central-1a and eu-central-1b with RDS Postgres Multi-AZ',
  },
  '050-multi-plane-cloud-app': {
    slug: 'multi-plane-cloud-app',
    category: 'System Flow',
    demoAddress: '050-multi-plane-cloud-app/slide/1',
    seoTitle: 'Draw multi-plane cloud system diagrams with AI',
    h1: 'Draw multi-plane cloud system diagrams with AI',
    seoDescription: 'Use AI to separate CI/CD build pipelines, live API requests, and async telemetry streams into clean horizontal planes.',
    summary: 'Separates CI/CD build pipelines, synchronous API traffic, and async telemetry enrichment into three horizontal bands.',
    prompt: 'draw our GitHub Actions deploys, Cloud Run API traffic, and Pub/Sub analytics stream',
  },
  '060-microservices-event-driven': {
    slug: 'microservices-event-driven',
    category: 'Microservices',
    demoAddress: '060-microservices-event-driven/slide/1',
    seoTitle: 'Draw event-driven microservices diagrams with AI',
    h1: 'Draw event-driven microservices diagrams with AI',
    seoDescription: 'Use AI to draw event-driven microservices architectures with async queues, database-per-service ownership, and observability boundaries.',
    summary: 'Async queue ingress, workflow fan-out, database-per-service stores, and a side Platform & Observability group.',
    prompt: 'draw our checkout services: an SQS queue, an order orchestrator, inventory, billing, and shipping',
  },
  '070-dual-path-rag-pipeline': {
    slug: 'dual-path-rag-pipeline',
    category: 'AI / RAG',
    demoAddress: '070-dual-path-rag-pipeline/slide/1',
    seoTitle: 'Draw RAG and AI pipeline architecture diagrams with AI',
    h1: 'Draw RAG pipeline architecture diagrams with AI',
    seoDescription: 'Use AI to compare managed and custom RAG ingestion pipelines converging on multimodal retrieval in one interactive diagram.',
    summary: 'Compares managed ingestion (Path A) and custom indexing (Path B) converging on shared multimodal retrieval.',
    prompt: 'compare AWS Bedrock Knowledge Bases with our own OpenSearch and Lambda pipeline',
  },
  '080-orders-data-model': {
    slug: 'orders-data-model',
    category: 'Data Model',
    demoAddress: '080-orders-data-model/slide/1',
    seoTitle: 'Draw entity-relationship (ER) diagrams with AI',
    h1: 'Draw entity-relationship (ER) diagrams with AI',
    seoDescription: 'Use AI to draw interactive entity-relationship (ER) database diagrams with field-to-field primary and foreign key links and cascade rules.',
    summary: 'Entity-relationship schema connecting primary and foreign key ports directly with cascade policy rules.',
    prompt: 'draw our billing tables: accounts, subscriptions, invoices, and payment events',
  },
  '090-cross-functional-swimlane': {
    slug: 'cross-functional-swimlane',
    category: 'Process',
    demoAddress: '090-cross-functional-swimlane/slide/1',
    seoTitle: 'Draw cross-functional swimlane flowcharts with AI',
    h1: 'Draw cross-functional swimlane flowcharts with AI',
    seoDescription: 'Use AI to draw swimlane process flowcharts showing team ownership, approval gates, and rework loops without crossing lines.',
    summary: 'Four horizontal team lanes with decision gates, clear upward corridors, and a bottom rework loop.',
    prompt: 'draw our vendor onboarding across Requester, Procurement, Security, and Finance',
  },
  '100-release-promotion-policy': {
    slug: 'release-promotion-policy',
    category: 'Delivery',
    demoAddress: '100-release-promotion-policy/slide/1',
    seoTitle: 'Draw Git branching and release workflow diagrams with AI',
    h1: 'Draw Git branching and release workflow diagrams with AI',
    seoDescription: 'Use AI to draw release promotion policy diagrams with merge gates, hotfix paths, and dashed backport return flows.',
    summary: 'Six-card Git promotion state flow with merge gate buttons, hotfix path, and dashed backport return.',
    prompt: 'draw how our changes get from a branch to production, with the CI and QA gates',
  },
  '110-presentation-slide-layouts': {
    slug: 'presentation-slide-layouts',
    category: 'Slides',
    demoAddress: '110-presentation-slide-layouts/slide/3/step/3',
    seoTitle: 'Build technical presentation slide decks with AI',
    h1: 'Build technical presentation slide decks with AI',
    seoDescription: 'Use AI to build interactive presentation slide decks featuring executive summaries, comparisons, split diagrams, reveals, and roadmaps.',
    summary: 'Five presentation slide layouts: summary, two-column comparison, stacked split flow, progressive reveal, and roadmap.',
    prompt: 'make three slides that compare our caching options',
  },
  '990-building-blocks': {
    slug: 'building-block-reference',
    category: 'Reference',
    demoAddress: '990-building-blocks/overview',
    seoTitle: 'Diagram building blocks: cards, tables, groups, and ports',
    h1: 'Diagram building blocks: cards, tables, groups, and ports',
    seoDescription: 'Explore every supported node kind, handle kind, edge kind, and semantic tone inside PresentMyDiagrams.',
    summary: 'Visual reference showing every supported node kind, handle kind, edge kind, and tone in one compact file.',
    prompt: 'draw our system with the card and line types that fit it',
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
  '020-site.css': 'assets/site.css',
  '150-site.js': 'assets/site.js',
  '030-og-image.png': 'og-image.png',
  '040-apple-touch-icon.png': 'apple-touch-icon.png',
  '050-hero-light.png': 'assets/ai-diagram-presentation.png',
  '060-hero-dark.png': 'assets/ai-diagram-presentation-dark.png',
  // Browsers ask for this path on `/demo/`, because the offline viewer declares no icon.
  '070-favicon.ico': 'favicon.ico',
  // Close-ups for the home page: a few boxes each, so their text stays readable when small.
  '190-hero-loop.mp4': 'assets/hero-loop.mp4',
  '200-hero-loop.jpg': 'assets/hero-loop.jpg',
  '170-hero-cut.mp4': 'assets/hero-cut.mp4',
  '160-hero-cut.jpg': 'assets/hero-cut.jpg',
};

const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  // A GitHub attachment redirects to a signed address on Amazon S3, so both hosts need access.
  "media-src 'self' https://github.com https://*.s3.amazonaws.com",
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

// A local preview plays the recordings on this computer, so a person can watch them before an upload.
// The publishing build never sets this, so it still fails on a video that has no address.
const LOCAL_VIDEOS = process.env.PMD_LOCAL_VIDEOS === '1';

/** Videos that some page plays, so the build copies only their stills. */
const played = new Set();

/** Draws one silent video that downloads nothing until the reader presses play. */
function video(name, caption) {
  const clip = DEMO.clips[name];
  const url = LOCAL_VIDEOS
    ? `/assets/video-${name}.mp4`
    : JSON.parse(fs.readFileSync(VIDEOS_FILE, 'utf8')).clips[name]?.url;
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
      // A request is a sentence to read and copy, so it wraps. Commands and folder trees keep their lines.
      const wraps = buf.join('\n').startsWith('Run npx ') ? ' class="prompt-block"' : '';
      out.push(`<pre${wraps}><code>${escapeHtml(buf.join('\n'))}</code></pre>`);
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
  const examplesActive = route.startsWith('/examples/');
  const nav = [
    link('/examples/', 'Examples', examplesActive ? 'nav-active' : '', examplesActive),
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

/** Loads the examples that `EXAMPLE_META` lists from `030-diagrams/`. */
export function loadExamples() {
  return Object.entries(EXAMPLE_META).map(([id, meta]) => {
    const file = `${id}.json`;
    const doc = JSON.parse(fs.readFileSync(path.join(DIAGRAMS_SRC, file), 'utf8'));
    const guideNode = doc.nodes.find((n) => n.id === 'example-guide');
    // The card's bullets repeat the sentence that the page already shows, so only its notes are rules.
    const rules = guideNode
      ? [...(guideNode.details ?? [])]
      : [
          'Includes all five node kinds: baseCard, databaseSchema, placeholder, labeledGroup, and textCard.',
          'Includes all three handle kinds (base, labeled, button) and all four edge kinds.',
          'Your AI assistant can print this file as a complete reference before it draws.',
        ];
    return {
      id,
      file,
      ...meta,
      title: doc.title,
      subtitle: doc.subtitle || meta.summary,
      slidesCount: doc.slides?.length ?? 0,
      nodesCount: doc.nodes.filter((n) => n.id !== 'example-guide').length,
      edgesCount: doc.edges.length,
      rules,
    };
  });
}

function exampleGrid(examples) {
  return `<div id="all-examples" class="example-grid">${examples
    .map(
      (t) => `<article class="example-card">
        <img class="example-thumb" src="/assets/examples/${escapeHtml(t.slug)}.png" alt="${escapeHtml(t.title)} diagram preview" width="1280" height="720" loading="lazy" />
        <div class="example-body">
          <span class="example-tag">${escapeHtml(t.category)}</span>
          <h2>${escapeHtml(t.title)}</h2>
          <p>${escapeHtml(t.summary)}</p>
          <div class="example-actions">
            ${link(`/examples/${t.slug}/`, 'About this example', 'example-link')}
            ${link(`/demo/#/${t.demoAddress}`, 'Open in demo', 'example-link secondary')}
          </div>
        </div>
      </article>`
    )
    .join('')}</div>`;
}

function examplesIndexBody(examples) {
  return `
    <article class="article-wide">
      <h1>Example diagrams and slides</h1>
      <p class="lead">Each example is finished and clickable. Open one in the live demo, then copy its sentence to get one about your own subject.</p>
      ${exampleGrid(examples)}
    </article>`;
}

function exampleDetailBody(example, allExamples) {
  const related = allExamples.filter((t) => t.id !== example.id).slice(0, 4);
  return `
    <article class="article">
      <p class="example-tag">${escapeHtml(example.category)}</p>
      <h1>${escapeHtml(example.h1)}</h1>
      <p class="lead">${escapeHtml(example.seoDescription)}</p>
      <p>${link(`/demo/#/${example.demoAddress}`, 'Open in live demo', 'button')}</p>
      <figure>
        <img class="shot" src="/assets/examples/${escapeHtml(example.slug)}.png" alt="${escapeHtml(example.h1)} preview in PresentMyDiagrams" width="1280" height="720" />
        <figcaption>${escapeHtml(example.subtitle)}</figcaption>
      </figure>
      <h2>Ask for one like it</h2>
      <p>Open your project in your AI assistant and give it this sentence.</p>
      <pre class="prompt-block"><code>${escapeHtml(examplePrompt(example))}</code></pre>
      <h2>Design and layout rules</h2>
      <ul class="points">${example.rules.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}</ul>
      <h2>Structure at a glance</h2>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Property</th><th>Value</th></tr></thead>
          <tbody>
            <tr><td>Slides</td><td>${example.slidesCount > 0 ? example.slidesCount : 'Overview canvas'}</td></tr>
            <tr><td>Cards and groups</td><td>${example.nodesCount}</td></tr>
            <tr><td>Connections</td><td>${example.edgesCount}</td></tr>
            <tr><td>Print the file</td><td><code>${USER_COMMAND} example ${escapeHtml(example.id)}</code></td></tr>
          </tbody>
        </table>
      </div>
    </article>
    <section class="narrow">
      <h2>More examples</h2>
      <ul class="guide-list">${related
        .map((r) => `<li>${link(`/examples/${r.slug}/`, escapeHtml(r.h1))}<span>${escapeHtml(r.summary)}</span></li>`)
        .join('')}</ul>
    </section>`;
}

function guideList(guides) {
  return `<ul class="guide-list">${guides
    .map((g) => `<li>${link(`/${g.slug}/`, escapeHtml(g.h1))}<span>${escapeHtml(g.description)}</span></li>`)
    .join('')}</ul>`;
}

const HOME_FEATURES = [
  ['Ask in plain words', 'Your AI assistant draws the diagram and updates it when things change.'],
  ['Present the same picture', 'Turn it into slides that move around the diagram. No screenshots to paste.'],
  ['Reveal step by step', 'Show one box at a time so your audience follows you.'],
  ['Click for details', 'Keep the picture simple and put explanations behind boxes and lines.'],
  ['Go deeper', 'Open a second diagram from any box, then return to the same slide.'],
  ['Tidy without dragging', 'Boxes are arranged for you. Pin the ones you want to place yourself.'],
  ['Works offline', 'Everything is one file. No server, account, or upload.'],
  ['Share or print', 'Send the file, save a slide as a picture, or export a PDF.'],
];

/** The sentence a reader copies. It names the command, so the assistant reads the drawing rules first. */
const examplePrompt = (example) =>
  `Run ${USER_COMMAND} and follow its instructions to ${example.prompt}, like its ${example.id} example.`;

/** Examples on the home page, named by the job a visitor has. */
const HOME_EXAMPLES = [
  ['040-multi-az-vpc', 'Show where your system runs'],
  ['080-orders-data-model', 'Explain how your data fits together'],
  ['110-presentation-slide-layouts', 'Pitch a proposal as slides'],
  ['030-c4-container', 'Draw how your app is built'],
  ['090-cross-functional-swimlane', 'Map a process across teams'],
  ['070-dual-path-rag-pipeline', 'Compare two ways to do something'],
  ['060-microservices-event-driven', 'Show services that pass messages'],
  ['050-multi-plane-cloud-app', 'Separate releases, requests, and data'],
  ['100-release-promotion-policy', 'Write down how changes get released'],
];

/** Short answers for readers that take the site as text, in `llms-full.txt`. */
const COMMON_QUESTIONS = [
  ['How do I draw my own diagram?', `Open your project in an AI coding assistant and say: "${START_SENTENCE}" The page it builds holds only your diagrams.`],
  ['Is it really free?', 'Yes. PresentMyDiagrams uses the MIT license for personal and work use. Your AI assistant may charge its own fee.'],
  ['What do I need?', 'Node.js 22.12 or newer and an AI assistant that can run commands: Claude, ChatGPT, Gemini, Copilot, or a local model and harness.'],
  ['Where do my diagrams go?', 'Nowhere unless you move them. Diagrams stay on your computer as JSON files and one offline HTML file.'],
  ['What tools pair well alongside it?', 'Use Excalidraw for freehand sketching, draw.io for cloud vendor icon packs, and Mermaid for small charts inside GitHub READMEs.'],
];

/** A clip served from the site itself, unlike the clips that video() plays from GitHub. */
function localVideo(name, label, extra = 'controls preload="none"') {
  return `<figure><video class="shot" ${extra} muted playsinline width="1280" height="720" poster="/assets/${name}.jpg" aria-label="${escapeHtml(label)}" src="/assets/${name}.mp4"></video></figure>`;
}

function homeBody(examples) {
  const card = ([id, job]) => {
    const t = examples.find((each) => each.id === id);
    return `<li class="pick">
      <div class="pick-shot"><img src="/assets/examples/${t.slug}.png" alt="${escapeHtml(t.title)} example" width="1280" height="720" /></div>
      <h3>${escapeHtml(job)}</h3>
      <p>${link(`/demo/#/${t.demoAddress}`, 'Try it', 'pick-try')} ${link(`/examples/${t.slug}/`, 'See the sentence')}</p>
    </li>`;
  };
  return `
    <section class="hero">
      <p class="eyebrow">Free. Open source (MIT). Never calls home.</p>
      <h1>Type one sentence. Present the picture.</h1>
      <p class="lead">Your AI coding assistant draws the diagram. You get one file to open in your browser, click through, and present.</p>
      <p class="actions">${link('/demo/', 'Try the live example', 'button')}${link(MADE_WITH.repository, 'Get it free on GitHub', 'button secondary')}</p>
      <div class="stage">${localVideo('hero-loop', 'Animation: a typed sentence becomes a pizza order diagram, presented step by step', 'autoplay loop controls')}</div>
      <p class="sub-note">An animation, sped up. A real drawing takes a minute or two.</p>
    </section>

    <section class="col" id="quickstart">
      <h2>Draw your own in one sentence</h2>
      <p>Open your project in your AI assistant and give it this. Change the last words to what you want drawn.</p>
      <pre class="prompt-block"><code>${escapeHtml(START_SENTENCE)}</code></pre>
      <p>You get <code>presentmydiagrams/index.html</code> in your project, with your diagrams only. Each new one joins the same page. There is nothing to install first. You need Node.js 22.12 or newer. Works with Claude, ChatGPT, Gemini, Copilot, and local models and harnesses.</p>
    </section>

    <section class="col">
      <h2>Click through a finished diagram</h2>
      <div class="stage">${localVideo('hero-cut', 'A tour of finished diagrams: open a detail, reveal steps, open an example')}</div>
    </section>

    <section class="col">
      <h2>See an example of what you need to explain</h2>
      <ul class="picks">${HOME_EXAMPLES.map(card).join('')}</ul>
    </section>

    <section class="col">
      <h2>Your diagrams stay with you</h2>
      <p>The tool sends nothing out. It has no server and no account.</p>
      <p class="links">${link('/enterprise/', 'Check it for enterprise use')}${link('/security/', 'Security tests')}${link('/diagram-to-slides/', 'Diagrams as slides')}${link('/ai-agent-diagrams/', 'How the AI draws')}${link(`${MADE_WITH.repository}/blob/main/010-docs/030-user-guide.md`, 'User guide')}${link(`${MADE_WITH.repository}/blob/main/LICENSE`, 'MIT license')}</p>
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
  // Addresses that people already saved keep working.
  write('_redirects', '/templates /examples/ 301\n/templates/ /examples/ 301\n/templates/* /examples/:splat 301\n');
  // The tab icon is the viewer's own logo, so the two never differ.
  write('favicon.svg', fs.readFileSync(BRAND_ICON));
  for (const [source, target] of Object.entries(ASSETS)) {
    write(target, fs.readFileSync(path.join(ASSETS_SRC, source)));
  }

  const guides = loadGuides();
  const examples = loadExamples();
  for (const [source, name] of Object.entries(SHOTS)) {
    write(`assets/${name}`, fs.readFileSync(path.join(SHOTS_SRC, source)));
  }
  for (const t of examples) {
    write(`assets/examples/${t.slug}.png`, fs.readFileSync(path.join(PREVIEWS_SRC, `${t.id}.png`)));
  }

  const author = { '@type': 'Person', name: MADE_WITH.creator, url: AUTHOR_URL };
  const homeDescription =
    'Free, MIT-licensed tool for AI diagrams and slides. Type one sentence and get a diagram you can click through and present, in one offline HTML file.';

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
      body: homeBody(examples),
    })
  );

  write(
    'examples/index.html',
    renderPage({
      title: `Example diagrams and slides | ${MADE_WITH.tool}`,
      description: 'See 10 finished examples of cloud, AI, data model, workflow, and slide diagrams drawn with PresentMyDiagrams.',
      route: '/examples/',
      graph: [
        { '@type': 'CollectionPage', name: 'Example diagrams and slides', url: `${SITE_ORIGIN}/examples/` },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
            { '@type': 'ListItem', position: 2, name: 'Examples', item: `${SITE_ORIGIN}/examples/` },
          ],
        },
      ],
      body: examplesIndexBody(examples),
    })
  );

  for (const t of examples) {
    const url = `${SITE_ORIGIN}/examples/${t.slug}/`;
    write(
      `examples/${t.slug}/index.html`,
      renderPage({
        title: `${t.seoTitle} | ${MADE_WITH.tool}`,
        description: t.seoDescription,
        route: `/examples/${t.slug}/`,
        ogType: 'article',
        graph: [
          { '@type': 'TechArticle', headline: t.h1, description: t.seoDescription, url, author },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
              { '@type': 'ListItem', position: 2, name: 'Examples', item: `${SITE_ORIGIN}/examples/` },
              { '@type': 'ListItem', position: 3, name: t.title, item: url },
            ],
          },
        ],
        body: exampleDetailBody(t, examples),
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
    ['/examples/', [script, '030-diagrams', '050-site/030-example-previews']],
    ...examples.map((t) => [`/examples/${t.slug}/`, [`030-diagrams/${t.file}`]]),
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
  if (LOCAL_VIDEOS) {
    for (const name of played) write(`assets/video-${name}.mp4`, fs.readFileSync(path.join(ROOT, DEMO.outDir, `${name}.mp4`)));
  }
  const list = (entries) => entries.map((g) => `- [${g.h1}](${SITE_ORIGIN}/${g.slug}/): ${g.description}`).join('\n');
  const raw = `${MADE_WITH.repository.replace('github.com', 'raw.githubusercontent.com')}/main`;
  const exampleList = examples.map((t) => `- [${t.h1}](${SITE_ORIGIN}/examples/${t.slug}/): ${t.seoDescription}`).join('\n');
  write(
    'llms.txt',
    `# ${MADE_WITH.tool}

> ${homeDescription}

## Start

Open a project in an AI coding assistant and say: "${START_SENTENCE}"

## Pages

- [Example diagrams and slides](${SITE_ORIGIN}/examples/): All 10 examples with live demo links and the sentence to copy.
${list(guides.filter((g) => g.nav))}

## Examples

${exampleList}

## Guides

${list(guides.filter((g) => !g.nav))}

## Full text and source

- [Text of every page in one file](${SITE_ORIGIN}/llms-full.txt)
- [README](${raw}/README.md)
- [User guide](${raw}/010-docs/030-user-guide.md)
- [Rules for AI agents that create diagrams](${raw}/030-diagrams/120-authoring-rules.md)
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
      `## Common questions\n\n${COMMON_QUESTIONS.map(([q, a]) => `${q}\n${a}`).join('\n\n')}`,
      `# Example diagrams and slides\n\nURL: ${SITE_ORIGIN}/examples/\n\n${examples.map((t) => `## ${t.h1}\nURL: ${SITE_ORIGIN}/examples/${t.slug}/\n${t.seoDescription}\nSentence: ${examplePrompt(t)}\n${t.rules.map((r) => `- ${r}`).join('\n')}`).join('\n\n')}`,
      ...guides.map((g) => `# ${g.h1}\n\nURL: ${SITE_ORIGIN}/${g.slug}/\n\n${g.lead}\n\n${plain(g.body)}`),
    ].join('\n\n') + '\n'
  );
  // RFC 9116 tells researchers where to report a flaw, and requires an expiry date.
  // Each build moves the date a year ahead.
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
