/**
 * What each demo video shows. The demo-video scripts in 040-scripts/120-demo-video/
 * own the look, the pointer, the timing, and the file size.
 */
const VIEWER = ['020-app', 'index.html', 'vite.config.ts', '040-scripts/040-credits.mjs'];
const diagrams = (...ids) => [...VIEWER, ...ids.map((id) => `030-diagrams/${id}.json`)];
const VARIANT = ['040-scripts/010-layout.mjs', '040-scripts/130-build-video-variant.mjs'];

const HUB = '020-start-here-hub';
const C4 = '030-c4-container';
const VPC = '040-multi-az-vpc';
const ER = '080-orders-data-model';
const SLIDES = '110-presentation-slide-layouts';

const card = (id) => `.react-flow__node[data-id="${id}"]`;
const at = (diagram, view = 'overview') => `#/${diagram}/${view}`;
/** `open` steps resolve against dist/index.html. */
const viewer = (diagram, view) => `index.html${at(diagram, view)}`;
const AFTER = `../exports/video-after.html${at(C4)}`;
const DRAWER = '[data-pmd-detail-drawer]';
const TOGGLE = '[data-pmd-slide-toggle="true"]';
const FAILOVER = '[data-pmd-edge-button="e-alb-az2"]';
const OPEN_ER = '[data-pmd-node="hub-er"] [data-pmd-diagram-link]';
const BACK = '[data-pmd-back="true"]';

const REQUEST = {
  do: 'note',
  label: 'YOU TELL YOUR AI AGENT',
  say: '“Add a Loyalty Program card connected to API Service.”',
};
const AGENT_WORK = { do: 'note', label: 'YOUR AI AGENT', say: 'Edits the diagram, runs the layout, and checks the result.' };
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
      title: 'Tour of PresentMyDiagrams',
      outcome: 'Ask for a change, present it step by step, and open the details',
      sources: [...diagrams(HUB, C4, VPC, ER, SLIDES), ...VARIANT],
      path: at(C4),
      ready: '.react-flow__node',
      steps: [
        REQUEST,
        AGENT_WORK,
        { do: 'open', value: AFTER },
        ZOOM_TO_NEW,
        { do: 'open', value: viewer(SLIDES, 'slide/3') },
        reveal('Press the right arrow to reveal the next step'),
        { do: 'open', value: viewer(HUB, 'slide/1') },
        { do: 'click', target: OPEN_ER, say: 'Click “Open” on Orders Data Model', settle: 2200 },
        { do: 'click', target: BACK, say: 'Click “Back to” to return to your slide', settle: 1800 },
        { do: 'open', value: viewer(VPC) },
        {
          do: 'click',
          target: FAILOVER,
          say: 'Click “failover rule” to read its details',
          result: { target: DRAWER, say: 'The panel explains when traffic fails over' },
        },
      ],
    },

    'ai-update': {
      title: 'Ask your AI agent for a change',
      outcome: 'A new card appears, connected and laid out',
      sources: [...diagrams(C4), ...VARIANT],
      path: at(C4),
      ready: '.react-flow__node',
      steps: [
        { do: 'wait', value: 1500 },
        REQUEST,
        AGENT_WORK,
        { do: 'open', value: AFTER },
        { do: 'wait', value: 1200 },
        ZOOM_TO_NEW,
        {
          do: 'click',
          target: card('loyalty-program'),
          say: 'Click the new “Loyalty Program” card',
          result: { target: DRAWER, say: 'Its details open in this panel' },
        },
      ],
    },

    'switch-and-explore': {
      title: 'Switch diagrams and find a card',
      outcome: 'Read the details of a line and jump to any card',
      sources: diagrams(HUB, VPC),
      path: at(HUB),
      ready: '.react-flow__node',
      steps: [
        {
          do: 'select',
          target: '#pmd-diagram-select',
          value: VPC,
          say: 'Choose “Multi-AZ High-Availability VPC” under “Diagrams”',
          settle: 1800,
        },
        {
          do: 'click',
          target: FAILOVER,
          say: 'Click “failover rule” on the dashed line',
          result: { target: DRAWER, say: 'The panel explains the failover rule' },
        },
        { do: 'key', value: 'Escape', keys: ['Esc'], say: 'Press Esc to close the panel', settle: 1200 },
        { do: 'type', target: 'input[aria-label="Search cards"]', value: 'Standby Database', say: 'Type “Standby Database” in “Search cards”' },
        { do: 'key', value: 'Enter', keys: ['Enter'], say: 'Press Enter to jump to the card', settle: 2500 },
      ],
    },

    'present-and-reveal': {
      title: 'Present a diagram as slides',
      outcome: 'Reveal it step by step, explore, and resume',
      sources: diagrams(SLIDES),
      path: at(SLIDES, 'slide/3'),
      ready: TOGGLE,
      steps: [
        reveal('Press the right arrow to reveal the next step'),
        reveal('Press the right arrow again', {
          target: '[data-pmd-slide-title-banner]',
          say: 'The banner shows the step that you reached',
        }),
        { do: 'click', target: TOGGLE, say: 'Click “Overview” to see the whole diagram', settle: 2000 },
        {
          do: 'click',
          target: TOGGLE,
          say: 'Click “Present Slides” to resume',
          settle: 1800,
          result: { target: '[data-pmd-slide-title-banner]', say: 'You are back on the same step' },
        },
      ],
    },

    'drill-and-zoom': {
      title: 'Open a deeper diagram and zoom',
      outcome: 'Inspect a data model, then return to your slide',
      sources: diagrams(HUB, ER),
      path: at(HUB, 'slide/1'),
      ready: OPEN_ER,
      steps: [
        { do: 'click', target: OPEN_ER, say: 'Click “Open” on Orders Data Model', settle: 2200 },
        {
          do: 'box',
          button: 'right',
          target: [card('orders'), card('payments')],
          say: 'Right-drag a box to zoom in',
          settle: 2000,
        },
        // The recorder demands a target; `at` replaces it with a point on empty canvas.
        {
          do: 'click',
          button: 'right',
          count: 2,
          target: 'body',
          at: [120, 520],
          say: 'Double right-click empty space to reset the zoom',
          settle: 2000,
        },
        { do: 'click', target: BACK, say: 'Click “Back to” to return to your slide', settle: 2000 },
      ],
    },

    'theme-and-pin': {
      title: 'Use dark mode and pin a layout',
      outcome: 'Copy card positions for your AI agent to keep',
      sources: diagrams(VPC),
      path: at(VPC),
      ready: '[data-pmd-settings="true"]',
      steps: [
        { do: 'click', target: '[data-pmd-settings="true"]', say: 'Click the gear to open “Settings”' },
        { do: 'click', target: '[data-pmd-theme="true"]', count: 2, say: 'Click “Theme” twice to choose dark' },
        { do: 'click', target: '[data-pmd-devtools="true"]', say: 'Click “Edit Layout”' },
        { do: 'drag', target: card('db-standby'), by: [0, -50], say: 'Drag a card to where you want it' },
        {
          do: 'click',
          target: 'button:has-text("Copy Positions")',
          say: 'Click “Copy Positions”, then paste to your agent',
          settle: 2000,
        },
      ],
    },

    'hover-neighbors': {
      title: 'See what a card connects to',
      outcome: 'Unrelated cards fade while you point',
      sources: diagrams(VPC),
      path: at(VPC),
      ready: card('app-az1'),
      steps: [{ do: 'hover', target: card('app-az1'), say: 'Point at a card, such as “App Cluster 1”', settle: 3500 }],
    },

    'line-details': {
      title: 'Read the details of a line',
      outcome: 'A panel explains what the line means',
      sources: diagrams(VPC),
      path: at(VPC),
      ready: FAILOVER,
      steps: [
        {
          do: 'click',
          target: FAILOVER,
          say: 'Click “failover rule”',
          result: { target: DRAWER, say: 'The panel explains when traffic fails over' },
        },
      ],
    },

    'show-map': {
      title: 'Show a map of the diagram',
      outcome: 'A small map shows where you are',
      sources: diagrams(VPC),
      path: at(VPC),
      ready: '[data-pmd-map="true"]',
      steps: [
        {
          do: 'click',
          target: '[data-pmd-map="true"]',
          say: 'Click “Map”',
          result: { target: '.react-flow__minimap', say: 'The map shows the whole diagram' },
        },
      ],
    },

    'shortcuts-help': {
      title: 'Find every shortcut',
      outcome: 'One panel lists the keys and mouse gestures',
      sources: diagrams(VPC),
      path: at(VPC),
      ready: 'button[aria-label="Toggle keyboard shortcuts"]',
      steps: [
        {
          do: 'click',
          target: 'button[aria-label="Toggle keyboard shortcuts"]',
          say: 'Click “?”',
          result: { target: '[data-pmd-shortcuts-popover]', say: 'Every shortcut is listed here' },
        },
      ],
    },
  },
};
