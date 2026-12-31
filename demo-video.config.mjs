/**
 * What each demo video shows. The demo-video scripts in 040-scripts/120-demo-video/
 * own the look, the pointer, the timing, and the file size.
 *
 * Catalog: 4 end-to-end tours + 7 focused single-feature clips (11 total).
 */
const VIEWER = ['020-app', 'index.html', 'vite.config.ts', '040-scripts/040-credits.mjs'];
const diagrams = (...ids) => [...VIEWER, ...ids.map((id) => `030-diagrams/${id}.json`)];
const VARIANT = ['040-scripts/010-layout.mjs', '040-scripts/130-build-video-variant.mjs'];

const HUB = '020-start-here-hub';
const C4 = '030-c4-container';
const VPC = '040-multi-az-vpc';
const ER = '080-orders-data-model';
const CLOUD = '050-multi-plane-cloud-app';
const SLIDES = '110-presentation-slide-layouts';

const card = (id) => `.react-flow__node[data-id="${id}"]`;
const at = (diagram, view = 'overview') => `#/${diagram}/${view}`;
/** `open` steps resolve against dist/index.html. */
const viewer = (diagram, view) => `index.html${at(diagram, view)}`;
const AFTER = `../exports/video-after.html${at(C4)}`;
const DRAWER = '[data-pmd-detail-drawer]';
const TOGGLE = '[data-pmd-slide-toggle="true"]';
const FAILOVER = '[data-pmd-edge-button="e-alb-az2"]';
const OPEN_C4 = '[data-pmd-node="hub-c4"] [data-pmd-diagram-link]';
const OPEN_ER = '[data-pmd-node="hub-er"] [data-pmd-diagram-link]';
const BACK = '[data-pmd-back="true"]';
const SETTINGS = '[data-pmd-settings="true"]';
const THEME = '[data-pmd-theme="true"]';
const MOTION = '[data-pmd-motion="true"]';
const EDIT_LAYOUT = '[data-pmd-edit-layout="true"]';
const MAP = '[data-pmd-map="true"]';
const SHORTCUTS_BTN = 'button[aria-label="Toggle keyboard shortcuts"]';
const ABOUT_BTN = 'button[aria-label="Toggle about panel"]';
const ABOUT_PANEL = '[data-pmd-about="true"]';

const REQUEST = {
  do: 'note',
  label: 'YOU TELL YOUR AI ASSISTANT',
  say: '“In our PresentMyDiagrams, add a Loyalty Program connected to API Service.”',
};
const AGENT_WORK = {
  do: 'note',
  label: 'YOUR AI ASSISTANT',
  say: 'Edits the diagram file, then builds and checks the page.',
};
const ZOOM_TO_NEW = {
  do: 'box',
  button: 'right',
  target: [card('api-service'), card('loyalty-program')],
  say: 'Right-drag a box to zoom in on the new card',
  settle: 1800,
};
const reveal = (say, result) => ({ do: 'key', value: 'ArrowRight', keys: ['→'], say, result });

export default {
  storageIssue: 4,
  manifest: '010-docs/010-assets/140-videos.json',
  outDir: 'exports/videos',
  documents: ['README.md', '010-docs/030-user-guide.md'],
  file: 'dist/index.html',
  build: 'npm run build && node 040-scripts/130-build-video-variant.mjs',

  clips: {
    hero: {
      title: 'Type one sentence. Present the picture.',
      outcome: 'Ask in one sentence. Get an interactive diagram and slide deck in one offline HTML file.',
      sources: diagrams(HUB, VPC, ER, SLIDES),
      path: at(VPC, 'slide/1'),
      ready: FAILOVER,
      steps: [
        {
          do: 'click',
          target: FAILOVER,
          say: 'Click “failover rule” to read policy details',
          result: { target: DRAWER, say: 'Rules stay behind clicks, keeping the diagram clean' },
        },
        { do: 'open', value: viewer(SLIDES, 'slide/3') },
        {
          do: 'note',
          label: 'PRESENT THE SAME DIAGRAM',
          say: 'Walk audiences through any flow one step at a time.',
        },
        reveal('Press → to reveal the next step live'),
        reveal('Press → again to reveal the reply', {
          target: '[data-pmd-slide-title-banner]',
          say: 'The view stays still while each piece appears',
        }),
        { do: 'open', value: viewer(HUB, 'slide/2') },
        {
          do: 'note',
          label: 'FINISHED EXAMPLES',
          say: 'See cloud, data, workflow, and slide examples. Yours holds only yours.',
        },
        { do: 'click', target: OPEN_ER, say: 'Click “Open” to drill into Orders Data Model', settle: 2000 },
        { do: 'click', target: BACK, say: 'Click “Back to” to return to your slide', settle: 1800 },
        {
          do: 'click',
          target: ABOUT_BTN,
          say: 'Click “i” for videos, GitHub, and MIT licenses',
          result: { target: ABOUT_PANEL, say: 'Free, open source, and offline.' },
        },
      ],
    },

    'pick-an-example': {
      title: 'Browse the finished examples',
      outcome: 'Explore architecture, cloud, data, workflow, and slide examples in one file',
      sources: diagrams(HUB, C4, ER),
      path: at(HUB, 'slide/2'),
      ready: OPEN_C4,
      steps: [
        { do: 'click', target: OPEN_C4, say: 'Click “Open” on C4 Container', settle: 2000 },
        { do: 'click', target: BACK, say: 'Click “Back to” to return to the hub', settle: 1800 },
        { do: 'click', target: OPEN_ER, say: 'Click “Open” on Orders Data Model', settle: 2000 },
        {
          do: 'click',
          target: BACK,
          say: 'Click “Back to” when done',
          result: { target: card('hub-welcome'), say: 'Each Open button shows one example' },
        },
      ],
    },

    'ai-update': {
      title: 'Describe a change in one sentence',
      outcome: 'Your AI assistant edits the diagram, lays out the cards, and checks the file',
      sources: [...diagrams(C4), ...VARIANT],
      path: at(C4),
      ready: '.react-flow__node',
      steps: [
        { do: 'wait', value: 1200 },
        REQUEST,
        AGENT_WORK,
        { do: 'open', value: AFTER },
        { do: 'wait', value: 1200 },
        ZOOM_TO_NEW,
        {
          do: 'click',
          target: card('loyalty-program'),
          say: 'Click the new “Loyalty Program” card',
          result: { target: DRAWER, say: 'Extra context lives in this side panel' },
        },
        { do: 'key', value: 'Escape', keys: ['Esc'], say: 'Press Esc to close the panel' },
        { do: 'move', at: [120, 520] },
        { do: 'click', button: 'right', count: 2, at: [120, 520], say: 'Double right-click empty space to zoom back out', settle: 1800 },
      ],
    },

    'present-and-reveal': {
      title: 'Present any diagram as step-by-step slides',
      outcome: 'Reveal ideas gradually, jump slides, inspect the whole map, and resume',
      sources: diagrams(SLIDES),
      path: at(SLIDES, 'slide/3'),
      ready: TOGGLE,
      steps: [
        reveal('Press the right arrow to reveal step 2'),
        reveal('Press the right arrow again for step 3', {
          target: '[data-pmd-slide-title-banner]',
          say: 'The banner tracks your exact reveal step',
        }),
        { do: 'click', target: '[data-pmd-slide-counter="true"]', say: 'Click the slide counter to jump' },
        { do: 'click', target: '[data-pmd-slide-picker="true"] [role="menuitem"] >> nth=0', say: 'Pick any slide from the list', settle: 1600 },
        { do: 'click', target: TOGGLE, say: 'Click “Overview” to explore the whole canvas', settle: 1800 },
        {
          do: 'click',
          target: TOGGLE,
          say: 'Click “Present Slides” to resume',
          settle: 1600,
          result: { target: '[data-pmd-slide-title-banner]', say: 'You return straight to your slide' },
        },
      ],
    },

    zoom: {
      title: 'Zoom in and back out',
      outcome: 'Look closely at any part, then return to your slide or see the whole diagram',
      sources: diagrams(CLOUD),
      path: at(CLOUD, 'slide/2'),
      ready: '.react-flow__node',
      steps: [
        {
          do: 'box',
          button: 'right',
          target: [card('api-gateway'), card('fargate')],
          say: 'Right-drag a box to zoom into part of your slide',
          settle: 1800,
        },
        { do: 'click', button: 'right', count: 2, at: [120, 520], say: 'Double right-click to return to your slide', settle: 1800 },
        { do: 'box', button: 'right', target: [card('dynamodb')], say: 'Right-drag to zoom in again', settle: 1800 },
        {
          do: 'key',
          value: '0',
          keys: ['0'],
          say: 'Press 0, or pick “Fit View”, to leave the slide and see all',
          settle: 1800,
          result: { target: TOGGLE, say: 'Choose “Present Slides” to go back to your slide' },
        },
      ],
    },

    'line-details': {
      title: 'Inspect line rules and neighbor connections',
      outcome: 'Keep pictures clean by moving rules behind clicks and fading unrelated cards',
      sources: diagrams(VPC),
      path: at(VPC),
      ready: FAILOVER,
      steps: [
        {
          do: 'click',
          target: FAILOVER,
          say: 'Click “failover rule” on the dashed line',
          result: { target: DRAWER, say: 'Policy details open in the side panel' },
        },
        { do: 'key', value: 'Escape', keys: ['Esc'], say: 'Press Esc to close the panel', settle: 1000 },
        { do: 'hover', target: card('app-az1'), say: 'Hover a card to highlight its neighbors', settle: 2800 },
      ],
    },

    'find-a-card': {
      title: 'Search and map large diagrams',
      outcome: 'Jump straight to any card by name and open the overview map',
      sources: diagrams(VPC),
      path: at(VPC),
      ready: card('app-az1'),
      steps: [
        { do: 'type', target: 'input[aria-label="Search cards"]', value: 'Standby Database', say: 'Type a name in “Search cards”' },
        { do: 'key', value: 'Enter', keys: ['Enter'], say: 'Press Enter to jump to the card', settle: 2000 },
        {
          do: 'click',
          target: MAP,
          say: 'Click “Map” to see where you are',
          result: { target: '.react-flow__minimap', say: 'The small map shows the whole diagram' },
        },
      ],
    },

    'pin-positions': {
      title: 'Drag any card and pin it permanently',
      outcome: 'Hand exact positions to your AI assistant so layouts never move them',
      sources: diagrams(VPC),
      path: at(VPC),
      ready: card('db-standby'),
      steps: [
        { do: 'click', target: SETTINGS, say: 'Click the gear to open “Settings”' },
        { do: 'click', target: EDIT_LAYOUT, say: 'Click “Edit Layout”' },
        { do: 'drag', target: card('db-standby'), by: [0, -50], say: 'Drag a card to where you want it' },
        {
          do: 'click',
          target: 'button:has-text("Copy Positions")',
          say: 'Click “Copy Positions”, then paste to your AI',
          settle: 1800,
        },
      ],
    },

    'save-picture': {
      title: 'Save a slide as a picture',
      outcome: 'Get a PNG or SVG file of one slide or the whole diagram, with no upload',
      sources: diagrams(VPC),
      path: at(VPC, 'slide/1'),
      ready: TOGGLE,
      steps: [
        { do: 'click', target: SETTINGS, say: 'Click the gear to open “Settings”' },
        {
          do: 'click',
          target: '[data-pmd-export="png"]',
          say: 'Click “Picture (PNG)” to save this slide',
          result: { target: '[data-pmd-export-status]', say: 'The picture is in your downloads folder' },
        },
        { do: 'click', target: TOGGLE, say: 'Click “Overview” to show the whole diagram', settle: 1800 },
        {
          do: 'click',
          target: '[data-pmd-export="svg"]',
          say: 'Click “Drawing you can edit (SVG)” to save everything',
          result: { target: '[data-pmd-export-status]', say: 'A drawing that stays sharp at any size' },
        },
      ],
    },

    'dark-theme': {
      title: 'Switch to dark mode and pause motion',
      outcome: 'Adjust theme and animations from Settings for comfortable presenting',
      sources: diagrams(VPC),
      path: at(VPC),
      ready: SETTINGS,
      steps: [
        { do: 'click', target: SETTINGS, say: 'Click the gear to open “Settings”' },
        { do: 'click', target: THEME, count: 2, say: 'Click “Theme” twice to select dark', settle: 1200 },
        { do: 'click', target: MOTION, say: 'Click “Pause Motion” to stop animations', settle: 1400 },
      ],
    },

    'shortcuts-help': {
      title: 'Shortcuts, video links, and offline licenses',
      outcome: 'Reach shortcuts, how-to videos, source code, and license notices in one click',
      sources: diagrams(VPC),
      path: at(VPC),
      ready: SHORTCUTS_BTN,
      steps: [
        {
          do: 'click',
          target: SHORTCUTS_BTN,
          say: 'Click “?” to see every shortcut',
          result: { target: '[data-pmd-shortcuts-popover]', say: 'Keys, mouse gestures, and video link' },
        },
        {
          do: 'click',
          target: ABOUT_BTN,
          say: 'Click “i” for videos, website, and licenses',
          result: { target: ABOUT_PANEL, say: 'Credits, GitHub link, and MIT licenses' },
        },
      ],
    },
  },
};
