/**
 * Vite build configuration producing one self-contained offline HTML bundle.
 *
 * Combines React, Tailwind CSS v4, and `vite-plugin-singlefile` with
 * `removeViteModuleLoader` enabled so `dist/index.html` runs over
 * `file://` with zero external asset chunks or runtime fetch() calls. Embeds
 * the creator credit and the license text of every bundled package, because the
 * HTML file travels without the repository that holds them.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { MADE_WITH, TOOL_LICENSE, TOOL_VERSION } from './040-scripts/040-credits.mjs';

// Matches the innermost package folder of a bundled module.
const PACKAGE_DIR_RE = /^(.*\/node_modules\/(?:@[^/]+\/)?[^/]+)\//;

/**
 * Reads the name, version, and full license text of one installed package.
 *
 * @param packageDir - Absolute package directory inside `node_modules`.
 * @returns Notice block for the embedded license list.
 * @throws {Error} When a bundled package ships no license file, so a release never omits a notice.
 */
function readNotice(packageDir: string): string {
  const meta = JSON.parse(fs.readFileSync(path.join(packageDir, 'package.json'), 'utf8'));
  const licenseFile = fs.readdirSync(packageDir).find((f) => /^licen[cs]e(\.|$)/i.test(f));
  if (!licenseFile) throw new Error(`No license file found for bundled package ${meta.name}.`);
  const text = fs.readFileSync(path.join(packageDir, licenseFile), 'utf8').trim();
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

const isTemplates = process.env.PMD_BUNDLE === 'templates';

/**
 * Redirects `diagramRegistry.ts` to `060-templates/` during template builds so
 * `020-app/` stays unchanged and `check:docs` fingerprints stay valid.
 *
 * @returns Vite plugin active only when `PMD_BUNDLE=templates`.
 */
function templateSourcePlugin(): Plugin {
  return {
    name: 'pmd-template-source',
    enforce: 'pre',
    transform(code, id) {
      if (!id.replace(/\\/g, '/').endsWith('/020-app/diagramRegistry.ts')) return null;
      return code
        .replace("'../030-diagrams/*.json'", "'../060-templates/*.json'")
        .replace("'!../030-diagrams/010-schema.json'", "'!../060-templates/010-schema.json'");
    },
  };
}

export default defineConfig({
  base: './',
  define: {
    __PMD_ABOUT__: JSON.stringify({ ...MADE_WITH, version: TOOL_VERSION, license: TOOL_LICENSE }),
  },
  plugins: [
    ...(isTemplates ? [templateSourcePlugin()] : []),
    react(),
    tailwindcss(),
    provenance(),
    // Remove Vite's module preloader: it fetches chunks, and a single HTML file has none.
    viteSingleFile({ removeViteModuleLoader: true }),
  ],
  build: {
    outDir: isTemplates ? 'dist-templates' : 'dist',
    assetsInlineLimit: 100000000,
    cssCodeSplit: false,
    emptyOutDir: true,
  },
});
