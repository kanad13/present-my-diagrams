/**
 * Vite build configuration producing one self-contained offline HTML bundle.
 *
 * Combines React, Tailwind CSS v4, and `vite-plugin-singlefile` with
 * `removeViteModuleLoader` enabled so `dist/index.html` runs over
 * `file://` with zero external asset chunks or runtime fetch() calls. Embeds
 * the creator credit and the license text of every bundled package, because the
 * HTML file travels without the repository that holds them. Adds a Content
 * Security Policy last, so a reader's browser enforces the offline promise.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import type { Plugin } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { MADE_WITH, TOOL_AUTHOR_URL, TOOL_LICENSE, TOOL_VERSION } from './040-scripts/040-credits.mjs';

// Packages that publish no license file. Each points to a copy of the upstream text.
const LICENSE_COPIES: Record<string, string> = {
  'react-compiler-runtime': './040-scripts/160-react-compiler-runtime-license.txt',
};

// Matches the innermost package folder of a bundled module.
const PACKAGE_DIR_RE = /^(.*\/node_modules\/(?:@[^/]+\/)?[^/]+)\//;

/**
 * Reads the name, version, and full license text of one installed package.
 *
 * @param packageDir - Absolute package directory inside `node_modules`.
 * @returns Notice block for the embedded license list.
 * @throws {Error} When a bundled package has no license file and no stored copy, so a release never omits a notice.
 */
function readNotice(packageDir: string): string {
  const meta = JSON.parse(fs.readFileSync(path.join(packageDir, 'package.json'), 'utf8'));
  const licenseFile = fs.readdirSync(packageDir).find((f) => /^licen[cs]e(\.|$)/i.test(f));
  const copy = LICENSE_COPIES[meta.name];
  const source = licenseFile ? path.join(packageDir, licenseFile) : copy && new URL(copy, import.meta.url);
  if (!source) throw new Error(`No license file found for bundled package ${meta.name}.`);
  const text = fs.readFileSync(source, 'utf8').trim();
  return `${meta.name} ${meta.version} (${meta.license})\n\n${text}`;
}

/**
 * Embeds creator metadata and third-party license notices in the built HTML.
 *
 * @returns Vite plugin that runs before the single-file plugin inlines assets.
 */
function provenance(): Plugin {
  return {
    name: 'pmd-provenance',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const { tool, creator, website, repository } = MADE_WITH;
        // A double hyphen inside an HTML comment would end it early.
        const credit = `Made with ${tool} by ${creator}\n  Website: ${website}\n  Source: ${repository}\n  License: ${TOOL_LICENSE}`.replace(/-(?=-)/g, '- ');
        const tags = [
          { name: 'generator', content: `${tool} ${TOOL_VERSION} by ${creator}` },
          { name: 'pmd-creator', content: creator },
          { name: 'pmd-website', content: website },
          { name: 'pmd-repository', content: repository },
        ].map((attrs) => ({ tag: 'meta', attrs, injectTo: 'head' as const }));

        // The dev server has no bundle, so only built files carry the notices of other packages.
        const packageDirs = new Set<string>();
        for (const output of Object.values(ctx.bundle ?? {})) {
          if (output.type !== 'chunk') continue;
          for (const moduleId of Object.keys(output.modules)) {
            const match = PACKAGE_DIR_RE.exec(moduleId.replace(/^\0/, ''));
            if (match) packageDirs.add(match[1]);
          }
        }
        const notices = [
          `${tool} ${TOOL_VERSION}\n\n${fs.readFileSync(new URL('./LICENSE', import.meta.url), 'utf8').trim()}`,
        ];
        if (packageDirs.size > 0) {
          // Tailwind contributes CSS but no JavaScript module, so add it by name.
          packageDirs.add(fileURLToPath(new URL('./node_modules/tailwindcss', import.meta.url)));
          notices.push(...[...packageDirs].sort().map(readNotice));
        }
        return {
          // A function keeps `$` signs in the credit literal.
          html: html.replace(/<html/i, () => `<!--\n  ${credit}\n-->\n<html`),
          tags: [
            ...tags,
            {
              tag: 'script',
              attrs: { type: 'text/plain', id: 'pmd-licenses' },
              // A license text that contains a closing script tag would cut the list short.
              children: notices.join(`\n\n${'-'.repeat(40)}\n\n`).replace(/<\/script/gi, '<\\/script'),
              injectTo: 'body' as const,
            },
          ],
        };
      },
    },
  };
}

// Matches each script element up to the first closing tag. The HTML parser ends a script at
// `</script` plus a space, a slash, or `>`, so one such character completes the match.
const SCRIPT_RE = /<script\b([^>]*)>([\s\S]*?)<\/script[\t\n\f\r />]/gi;

/**
 * Builds the policy that the built page carries.
 *
 * Nothing loads from the network. Only the scripts that this build inlined may run,
 * each named by its SHA-256 hash, so markup injected later cannot run code.
 * `'self'` for images lets the hosted demo show the website's icon.
 *
 * @param html - Final single-file page.
 * @returns Value of the `Content-Security-Policy` meta element.
 */
export function buildPolicy(html: string): string {
  const hashes = [...html.matchAll(SCRIPT_RE)]
    // A `text/plain` element holds data, such as the license list, and never runs.
    .filter(([, attributes]) => !/\stype=["']text\/plain["']/i.test(attributes))
    // Browsers turn Windows line endings into `\n` before they hash, so this does too.
    .map(([, , code]) => `'sha256-${createHash('sha256').update(code.replace(/\r\n?/g, '\n'), 'utf8').digest('base64')}'`);
  return [
    "default-src 'none'",
    `script-src ${hashes.join(' ')}`,
    // React Flow positions cards and lines with style attributes.
    "style-src 'unsafe-inline'",
    "img-src 'self' data:",
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; ');
}

/**
 * Writes the Content Security Policy into the finished HTML.
 *
 * @returns Vite plugin that must run after the single-file plugin has inlined every script.
 */
function contentSecurityPolicy(): Plugin {
  return {
    name: 'pmd-csp',
    enforce: 'post',
    generateBundle: {
      // `order` places this after the single-file plugin's own `generateBundle` hook.
      order: 'post',
      handler(_options, bundle) {
        const page = bundle['index.html'];
        if (page?.type !== 'asset') throw new Error('The build produced no index.html.');
        const html = String(page.source);
        // The policy covers only what follows it, so it goes right after the character set.
        const next = html.replace(
          /<meta charset="UTF-8"\s*\/?>/i,
          (charset) => `${charset}\n    <meta http-equiv="Content-Security-Policy" content="${buildPolicy(html)}" />`
        );
        if (next === html) throw new Error('index.html needs <meta charset="UTF-8" /> to place the security policy.');
        page.source = next;
      },
    },
  };
}

export default defineConfig(async ({ command }) => ({
  base: './',
  // A user's project can hold another React. Two copies in one page break the viewer.
  resolve: { dedupe: ['react', 'react-dom'] },
  define: {
    __PMD_ABOUT__: JSON.stringify({ ...MADE_WITH, authorUrl: TOOL_AUTHOR_URL, version: TOOL_VERSION, license: TOOL_LICENSE }),
  },
  plugins: [
    // Fast Refresh serves development only. In a build, this plugin would import the Vite of a
    // user's project, which can be too old for it.
    command === 'serve' ? (await import('@vitejs/plugin-react')).default() : null,
    tailwindcss(),
    provenance(),
    // Remove Vite's module preloader: it fetches chunks, and a single HTML file has none.
    viteSingleFile({ removeViteModuleLoader: true }),
    contentSecurityPolicy(),
  ],
  build: {
    outDir: 'dist',
    assetsInlineLimit: 100000000,
    cssCodeSplit: false,
    emptyOutDir: true,
  },
}));
