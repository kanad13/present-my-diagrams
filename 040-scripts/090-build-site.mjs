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

export const SITE_ORIGIN = 'https://presentmydiagrams.com';
export const SITE_DIR = path.join(ROOT, 'dist-site');
const SITE_SRC = path.join(ROOT, '050-site');
const GUIDES_SRC = path.join(SITE_SRC, '010-guides');
const ASSETS_SRC = path.join(SITE_SRC, '020-assets');
const SHOTS_SRC = path.join(ROOT, '010-docs', '010-assets');

/** Published name of each viewer screenshot. Search engines read the file name. */
const SHOTS = {
  '010-start-here-slide.png': 'diagram-shown-as-slide.png',
  '020-start-here-overview.png': 'process-flowchart.png',
  '030-interactive-drawer.png': 'diagram-details-on-click.png',
  '040-edit-layout-and-search.png': 'search-and-move-boxes.png',
  '050-slide-walkthrough.png': 'incident-walkthrough-slide.png',
  '060-dark-mode-multi-cloud.png': 'cloud-architecture-diagram.png',
  '080-reveal-steps.png': 'step-by-step-reveal.png',
  '090-linked-diagram.png': 'entity-relationship-diagram.png',
  '110-building-blocks.png': 'diagram-building-blocks.png',
  '120-zoom-to-area.png': 'zoom-into-large-diagram.png',
};

// The publish script writes the upload addresses, so no page holds one that someone typed.
const VIDEOS_FILE = path.join(ROOT, '010-docs', '010-assets', '140-videos.json');
const VIDEOS = {
  hero: { poster: '120-video-hero.jpg', label: 'Tour of PresentMyDiagrams' },
  'present-and-reveal': { poster: '130-video-present-and-reveal.jpg', label: 'Presenting a diagram step by step' },
  'ai-update': { poster: '140-video-ai-update.jpg', label: 'Asking an AI assistant to change a diagram' },
};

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
  '080-flowchart.png': 'assets/flowchart-example.png',
  '090-cloud-architecture.png': 'assets/cloud-architecture-example.png',
  '100-data-model.png': 'assets/data-model-example.png',
  '110-incident-timeline.png': 'assets/incident-timeline-example.png',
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

/** Draws one silent video that downloads nothing until the reader presses play. */
function video(name, caption) {
  const clip = VIDEOS[name];
  const url = JSON.parse(fs.readFileSync(VIDEOS_FILE, 'utf8')).clips[name]?.url;
  if (!clip || !url) throw new Error(`050-site: no video named ${name}. Check VIDEOS and 140-videos.json.`);
  return `<figure><video class="shot" controls muted playsinline preload="none" poster="/assets/video-${name}.jpg" aria-label="${escapeHtml(clip.label)}" src="${escapeHtml(url)}"></video><figcaption>${escapeHtml(caption)}</figcaption></figure>`;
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
        items.push(`<li>${renderInline(lines[i].replace(/^-\s+/, ''))}</li>`);
        i += 1;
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
  const nav = loadGuides()
    .filter((p) => p.nav)
    .map((p) => link(`/${p.slug}/`, escapeHtml(p.nav), route === `/${p.slug}/` ? 'nav-active' : '', route === `/${p.slug}/`));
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

const HOME_KINDS = [
  ['flowchart-example.png', 'Flowcharts', 'Flowchart from customer to order app, payment, and the orders table'],
  ['cloud-architecture-example.png', 'Cloud architecture', 'Cloud architecture diagram of an AWS region with a gateway, workers, and a database'],
  ['data-model-example.png', 'Data models', 'Entity-relationship diagram linking customers, orders, and payments'],
  ['incident-timeline-example.png', 'Incident walkthroughs', 'Incident timeline of a config push, a retry storm, and recovery'],
];

const HOME_QUESTIONS = [
  ['Is it really free?', 'Yes, for personal and work use. Your AI assistant may charge its own fee.'],
  ['What do I need?', 'A computer with Node.js 22 or newer, and an AI coding assistant.'],
  ['Where do my diagrams go?', 'They stay on your computer. A cloud AI assistant still sends what it reads to its provider.'],
  ['What can it not do?', 'It has no freehand drawing, shared live editing, cloud vendor icons, or PowerPoint export.'],
];

function homeBody(guides) {
  return `
    <section class="hero">
      <h1>Open-source diagrams and presentations, drawn by your AI assistant</h1>
      <p class="lead">Describe a system or a process in everyday words. Get a diagram you can click through and present as slides, in one file that works offline.</p>
      <p class="actions">${link('/demo/', 'Try the live demo', 'button')}${link(MADE_WITH.repository, 'View the code on GitHub', 'button secondary')}</p>
      <p class="note">Free under the MIT license. No sign-up.</p>
    </section>
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="/assets/ai-diagram-presentation-dark.png" />
      <img class="shot" src="/assets/ai-diagram-presentation.png" width="1530" height="870" alt="A pizza order drawn as connected boxes and shown as the first slide of a presentation" />
    </picture>

    <section class="narrow">
      <h2>See it in one minute</h2>
      ${video('hero', 'Silent tour: ask for a diagram, present it step by step, open the details, and zoom in.')}
    </section>

    <section>
      <h2>What you get</h2>
      <ul class="grid">${HOME_FEATURES.map(([h, t]) => `<li><h3>${h}</h3><p>${t}</p></li>`).join('')}</ul>
    </section>

    <section>
      <h2>Diagrams you can make</h2>
      <div class="kinds">${HOME_KINDS.map(
        ([name, label, alt]) =>
          `<figure><img class="shot" src="/assets/${name}" alt="${alt}" width="900" height="600" loading="lazy" /><figcaption>${label}</figcaption></figure>`
      ).join('')}</div>
    </section>

    <section class="narrow">
      <h2>How it works</h2>
      <ol class="steps">
        <li><h3>Download it</h3><p>Copy the project from GitHub and set it up once.</p></li>
        <li><h3>Ask</h3><p>Tell your AI assistant: <em>“Draw how our checkout works, and make slides for new staff.”</em></p></li>
        <li><h3>Present</h3><p>Open the file in your browser and use the arrow keys.</p></li>
      </ol>
    </section>

    <section class="band">
      <h2>Open source, and yours to change</h2>
      <p>The whole tool is public: the viewer, the layout, the checks, and this website. Use it at work, copy it, and change it under the ${link(`${MADE_WITH.repository}/blob/main/LICENSE`, 'MIT license')}.</p>
      <p class="links">${link(`${MADE_WITH.repository}#see-every-interaction-in-action`, 'Watch more videos')}${link(`${MADE_WITH.repository}/blob/main/010-docs/030-user-guide.md`, 'Read the user guide')}${link(ISSUES_URL, 'Report a problem or suggest a feature')}</p>
    </section>

    <section class="narrow">
      <h2>Common questions</h2>
      <dl class="questions">${HOME_QUESTIONS.map(([q, a]) => `<dt>${q}</dt><dd>${a}</dd>`).join('')}</dl>
    </section>

    <section class="narrow">
      <h2>Guides</h2>
      ${guideList(guides.filter((g) => !g.nav))}
    </section>`;
}

/**
 * The notices describe this website, and the license covers the software. They name no person,
 * and a GitHub ticket is the only contact.
 */
function noticePages() {
  const questions = `<h2>Questions</h2>
        <p>For any question about this notice or this website, please ${link(ISSUES_URL, 'raise a ticket on GitHub')}. Tickets are public, so please do not include personal information.</p>`;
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

  for (const [name, clip] of Object.entries(VIDEOS)) {
    write(`assets/video-${name}.jpg`, fs.readFileSync(path.join(ASSETS_SRC, clip.poster)));
  }

  const guides = loadGuides();
  for (const [source, name] of Object.entries(SHOTS)) {
    write(`assets/${name}`, fs.readFileSync(path.join(SHOTS_SRC, source)));
  }

  const author = { '@type': 'Person', name: MADE_WITH.creator, url: AUTHOR_URL };
  const homeDescription =
    'Free, open-source diagram and presentation tool. Your AI assistant draws it; you click through it, present it, and share one offline file.';

  write(
    'index.html',
    renderPage({
      title: 'Open-source AI diagram and presentation tool | PresentMyDiagrams',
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
      body: homeBody(guides),
    })
  );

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
  const list = (entries) => entries.map((g) => `- [${g.h1}](${SITE_ORIGIN}/${g.slug}/): ${g.description}`).join('\n');
  const raw = `${MADE_WITH.repository.replace('github.com', 'raw.githubusercontent.com')}/main`;
  write(
    'llms.txt',
    `# ${MADE_WITH.tool}

> ${homeDescription}

## Pages

${list(guides.filter((g) => g.nav))}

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
      ...guides.map((g) => `# ${g.h1}\n\nURL: ${SITE_ORIGIN}/${g.slug}/\n\n${g.lead}\n\n${plain(g.body)}`),
    ].join('\n\n') + '\n'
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
