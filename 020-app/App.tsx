/**
 * Top-level PresentMyDiagrams workspace: the switcher, the canvas, and its panels.
 *
 * Architectural Purpose:
 *   Owns the state that several controls share: the open diagram, the deck
 *   position, the camera, and the open panels.
 *
 * Approach & Invariants:
 *   Hides cards that a later reveal step shows. Fades other elements to `0.22` in
 *   Slide View and to `0.35` when a reader points at a card in Overview. Every
 *   camera move that waits for a new layout goes through `scheduleCamera`, so a newer
 *   move always replaces an older one. `Escape` closes one layer at a time: zoom box,
 *   slide list, popup, `DetailDrawer`, `EditLayoutPanel`, then Slide View.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FocusEvent as ReactFocusEvent, KeyboardEvent as ReactKeyboardEvent, MouseEvent as ReactMouseEvent } from 'react';
import {
  Background,
  BackgroundVariant,
  MiniMap,
  Panel,
  ReactFlow,
  ReactFlowProvider,
  getViewportForBounds,
  useEdgesState,
  useNodesState,
  useReactFlow,
} from '@xyflow/react';
import type { Rect } from '@xyflow/react';
import type { DetailPayload } from './types';
import { REGISTERED_DIAGRAMS, getDiagramTitle } from './diagramRegistry';
import { nodeTypes } from './010-nodes';
import type { AppNode } from './010-nodes/BaseCardNode';
import { edgeTypes } from './020-edges';
import type { AppEdge } from './020-edges/EdgeWithButton';
import { MarqueeZoom, NodeSearch, SlideControls, ZoomSelect, ZoomSlider } from './030-controls';
import { usePointerBlur } from './030-controls/usePointerBlur';
import { EditLayoutPanel } from './040-misc/EditLayoutPanel';
import { AboutPanel } from './040-misc/AboutPanel';
import { DetailDrawer } from './040-misc/DetailDrawer';
import { SettingsPanel } from './040-misc/SettingsPanel';
import { ShortcutsPanel } from './040-misc/ShortcutsPanel';
import { buildFlowGraph, computeHoverActiveIds } from './flowGraph';
import { InteractionContext, buildEdgeDetail, buildNodeDetail } from './interactionContext';
import { clampPosition, findNodePosition, movePosition, splitByReveal } from './slideNavigation';
import type { DeckPosition } from './slideNavigation';
import { getToneStyle } from './tones';
import { getDefaultLocation, readLocation, readReturnTo, writeLocation } from './viewerLocation';
import type { ViewMode, ViewerLocation } from './viewerLocation';
import { useMediaQuery } from './useMediaQuery';
import { useTheme } from './theme';
import { CAMERA_MOVE_MS, MAX_ZOOM, MIN_ZOOM, SLIDE_MAX_ZOOM, ZOOM_STEP, ZOOM_STEP_MS, easeCamera, easeStep, getFitPadding } from './viewport';

const SLIDE_DIMMED_OPACITY = 0.22; // Keeps surrounding context legible without competing with the active slide.
const HOVER_DIMMED_OPACITY = 0.35; // Keeps softened text readable.
const EDGE_LABEL_BG_OPACITY = 0.96; // Hides the line behind a label, but not a crossing one.

const ICON_SVG = 'h-3.5 w-3.5 shrink-0';
const BrandIcon = (
  <svg className={ICON_SVG} viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true">
    <path d="M604-180v-65h-94q-24.75 0-42.37-17.63Q450-280.25 450-305v-350h-93v70q0 24.75-17.62 42.37Q321.75-525 297-525H140q-24.75 0-42.37-17.63Q80-560.25 80-585v-195q0-24.75 17.63-42.38Q115.25-840 140-840h157q24.75 0 42.38 17.62Q357-804.75 357-780v65h247v-65q0-24.75 17.63-42.38Q639.25-840 664-840h156q24.75 0 42.38 17.62Q880-804.75 880-780v195q0 24.75-17.62 42.37Q844.75-525 820-525H664q-24.75 0-42.37-17.63Q604-560.25 604-585v-70h-94v350h94v-70q0-24.75 17.63-42.38Q639.25-435 664-435h156q24.75 0 42.38 17.62Q880-399.75 880-375v195q0 24.75-17.62 42.37Q844.75-120 820-120H664q-24.75 0-42.37-17.63Q604-155.25 604-180Z" />
  </svg>
);
const SettingsIcon = (
  <svg className={ICON_SVG} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
  </svg>
);
const BackArrowIcon = (
  <svg className={ICON_SVG} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M19 12H5" />
    <path d="m12 19-7-7 7-7" />
  </svg>
);

// React Flow reads `keyboardDisabled` while its arrow-key moves are on and `default` while they are
// off, which is the reverse of what the names suggest.
const ARIA_LABEL_CONFIG = {
  'node.a11yDescription.default':
    'Press Enter or Space to open the details. Arrow keys move through the slides.',
  'node.a11yDescription.keyboardDisabled':
    'Press Enter or Space to open the details. Arrow keys then move the card. Press Escape to close the details.',
  'node.a11yDescription.ariaLiveMessage': ({
    direction,
    x,
    y,
  }: {
    direction: string;
    x: number;
    y: number;
  }) => `Moved selected card ${direction}. New position, x: ${Math.round(x)}, y: ${Math.round(y)}.`,
  'edge.a11yDescription.default': 'Press Enter or Space to open the details.',
  'controls.ariaLabel': 'Canvas controls',
  'minimap.ariaLabel': 'Diagram overview minimap',
  'handle.ariaLabel': 'Connection handle',
};

// `+` needs Shift on many keyboards, so its key also works without Shift.
const ZOOM_KEYS: Record<string, 1 | -1> = { '+': 1, '=': 1, '-': -1 };

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500';
const QUIET_BUTTON =
  'border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700';
const PRESSED_BUTTON =
  'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900';
const BAR_BUTTON = `flex h-7 min-w-7 items-center justify-center rounded border px-2 font-mono text-[11px] font-semibold transition-colors ${FOCUS_RING}`;
const BAR_DIVIDER = <span className="h-4 w-px bg-slate-200 dark:bg-slate-700" aria-hidden="true" />;

// The examples start here. A user's own diagram sorts before it and becomes the home screen.
const EXAMPLE_HUB_ID = '020-start-here-hub';

/**
 * Checks whether a focused control needs the slide keys for itself.
 *
 * @param element - Element that has focus.
 * @returns `true` inside form controls, panels, and menus.
 */
function ownsArrowKeys(element: Element | null): boolean {
  return Boolean(element?.closest('input, textarea, select, aside, [role="dialog"], [role="menu"]'));
}

/**
 * Renders the interactive canvas workspace for the requested location.
 *
 * @param props - Requested location and navigation callbacks.
 * @param props.request - Location to show; a new object always moves the viewer there.
 * @param props.returnTo - Diagram that linked here, or `null`.
 * @param props.onOpenDiagram - Callback that opens a diagram, with `true` when a link opened it.
 * @returns Full-viewport header, React Flow canvas, controls, and detail drawer.
 */
function DiagramWorkspace({
  request,
  returnTo,
  onOpenDiagram,
}: {
  request: ViewerLocation;
  returnTo: string | null;
  onOpenDiagram: (id: string, viaLink?: boolean) => void;
}) {
  const activeDoc =
    REGISTERED_DIAGRAMS.find((doc) => doc.id === request.diagramId) ?? REGISTERED_DIAGRAMS[0];
  const { preference, resolvedTheme, cyclePreference } = useTheme();
  const initial = useMemo(() => buildFlowGraph(activeDoc), [activeDoc]);

  const [nodes, setNodes, onNodesChange] = useNodesState<AppNode>(initial.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<AppEdge>(initial.edges);
  // `null` means the reader has not chosen: motion follows the system setting, and the map stays hidden.
  const [motionChoice, setMotionChoice] = useState<boolean | null>(null);
  const [miniMapChoice, setMiniMapChoice] = useState<boolean | null>(null);
  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const isMotionOn = motionChoice ?? !prefersReducedMotion;
  // Starts hidden so the canvas stays uncluttered; readers toggle it anytime with Map.
  const showMiniMap = miniMapChoice ?? false;
  const [showEditLayout, setShowEditLayout] = useState(false);
  // Popups share a single active slot so opening one closes the others.
  const [openPopup, setOpenPopup] = useState<'shortcuts' | 'about' | 'settings' | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [detail, setDetail] = useState<DetailPayload | null>(null);
  const slides = useMemo(() => activeDoc.slides ?? [], [activeDoc]);
  const hasSlides = slides.length > 0;
  const [viewMode, setViewMode] = useState<ViewMode>(request.viewMode);
  const [position, setPosition] = useState<DeckPosition>(request.position);
  // Adopting a new request during render keeps the old slide out of the new diagram's address.
  const [shownRequest, setShownRequest] = useState(request);
  if (request !== shownRequest) {
    setShownRequest(request);
    setViewMode(request.viewMode);
    setPosition(request.position);
  }
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const cancelCameraRef = useRef<() => void>(() => {});
  const suppressHoverUntilRef = useRef(0);
  const zoomGlideRef = useRef({ target: 1, endsAt: 0 });
  const { fitView, getNodesBounds, getViewport, getZoom, setViewport, zoomTo } = useReactFlow();
  const switcherBlur = usePointerBlur();

  const scheduleCamera = useCallback((move: (size: { width: number; height: number }) => void, settle = false) => {
    cancelCameraRef.current();
    const run = () => {
      const canvas = canvasRef.current;
      if (canvas) move({ width: canvas.clientWidth, height: canvas.clientHeight });
    };
    // Two frames let React Flow measure new cards and a canvas that the drawer narrowed.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(run);
    });
    // A newly opened diagram can need longer on a slow machine, so frame it once more.
    const timer = settle ? window.setTimeout(run, 120) : 0;
    cancelCameraRef.current = () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, []);

  const moveCamera = useCallback(
    (
      view: 'overview' | 'slide',
      targetIds: string[],
      { maxZoom, duration, settle = false }: { maxZoom?: number; duration: number; settle?: boolean }
    ) =>
      scheduleCamera((size) => {
        void fitView({
          nodes: targetIds.map((id) => ({ id })),
          padding: getFitPadding(view, getNodesBounds(targetIds), size, showMiniMap),
          maxZoom,
          duration: isMotionOn ? duration : 0,
          ease: easeCamera,
        });
      }, settle),
    [scheduleCamera, fitView, getNodesBounds, isMotionOn, showMiniMap]
  );

  // Margins for the bars would make a large box zoom out, so the box fills the canvas.
  const frameArea = useCallback(
    (area: Rect) =>
      scheduleCamera(({ width, height }) => {
        void setViewport(getViewportForBounds(area, width, height, MIN_ZOOM, MAX_ZOOM, 0), {
          duration: isMotionOn ? CAMERA_MOVE_MS : 0,
          ease: easeCamera,
        });
      }),
    [scheduleCamera, setViewport, isMotionOn]
  );

  // React Flow's own double-click zoom has a fixed, faster speed, so this replaces it.
  const zoomAtPointer = (event: ReactMouseEvent) => {
    if (!(event.target as Element).matches('.react-flow__pane')) return;
    const { clientX, clientY, shiftKey } = event;
    scheduleCamera(() => {
      const canvas = canvasRef.current?.getBoundingClientRect();
      if (!canvas) return;
      const view = getViewport();
      const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, view.zoom * (shiftKey ? 0.5 : 2)));
      // Keeps the spot below the pointer in place.
      const keep = (pointer: number, offset: number) => pointer - ((pointer - offset) * zoom) / view.zoom;
      void setViewport(
        { x: keep(clientX - canvas.left, view.x), y: keep(clientY - canvas.top, view.y), zoom },
        { duration: isMotionOn ? CAMERA_MOVE_MS : 0, ease: easeCamera }
      );
    });
  };

  const zoomStep = useCallback(
    (direction: 1 | -1) => {
      cancelCameraRef.current();
      // During a glide the current zoom lags, so a quick second press starts from the target.
      const glide = zoomGlideRef.current;
      const from = performance.now() < glide.endsAt ? glide.target : getZoom();
      const target = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, from * ZOOM_STEP ** direction));
      const duration = isMotionOn ? ZOOM_STEP_MS : 0;
      zoomGlideRef.current = { target, endsAt: performance.now() + duration };
      void zoomTo(target, { duration, ease: easeStep });
    },
    [getZoom, zoomTo, isMotionOn]
  );

  const frameSlide = useCallback(
    (index: number, duration: number, settle = false) =>
      moveCamera('slide', slides[index].targetIds, { maxZoom: SLIDE_MAX_ZOOM, duration, settle }),
    [moveCamera, slides]
  );
  const frameOverview = useCallback(
    (duration: number, settle = false) =>
      moveCamera('overview', activeDoc.nodes.map((node) => node.id), { duration, settle }),
    [moveCamera, activeDoc]
  );

  // Only a new request may reset the canvas. The ref keeps theme, motion, and minimap changes from doing it.
  const frameRequestRef = useRef(() => {});
  frameRequestRef.current = () => {
    if (request.viewMode === 'slides' && hasSlides) frameSlide(request.position.slide, 0, true);
    else frameOverview(0, true);
  };
  useEffect(() => {
    setNodes(initial.nodes);
    setEdges(initial.edges);
    setDetail(null);
    setHoveredNodeId(null);
    // Suppress accidental hover dimming/tooltips immediately after a drill-down or switch.
    suppressHoverUntilRef.current = performance.now() + 350;
    frameRequestRef.current();
    // Following a link removes the button that had focus, so continue from the canvas.
    if (document.activeElement === document.body) canvasRef.current?.focus();
    return () => cancelCameraRef.current();
  }, [initial, request, setNodes, setEdges]);

  // Moves inside a diagram update the address in place, so Back leaves the diagram in one press.
  useEffect(() => {
    writeLocation('replace', { diagramId: activeDoc.id, viewMode, position });
  }, [activeDoc, viewMode, position]);

  const reveal = useMemo(() => {
    const slide = viewMode === 'slides' ? slides[position.slide] : undefined;
    return slide ? splitByReveal(slide, position.step, activeDoc.nodes, activeDoc.edges) : null;
  }, [activeDoc, viewMode, slides, position]);

  const hoverActive = useMemo(
    () =>
      viewMode === 'overview' && hoveredNodeId ? computeHoverActiveIds(hoveredNodeId, activeDoc) : null,
    [activeDoc, viewMode, hoveredNodeId]
  );

  useEffect(() => {
    const pickOpacity = (slideDimmed: boolean, hoverDimmed: boolean) =>
      slideDimmed ? SLIDE_DIMMED_OPACITY : hoverDimmed ? HOVER_DIMMED_OPACITY : 1;
    setNodes((prev) =>
      prev.map((node) => {
        const upcoming = reveal?.upcoming.has(node.id) ?? false;
        const slideDimmed = reveal !== null && !reveal.shown.has(node.id);
        const hoverDimmed = hoverActive !== null && !hoverActive.nodes.has(node.id);
        return {
          ...node,
          focusable: !slideDimmed,
          // Also removes the buttons inside a faded card from the Tab order.
          domAttributes: { inert: slideDimmed },
          style: {
            ...node.style,
            opacity: upcoming ? 0 : pickOpacity(slideDimmed, hoverDimmed),
            // The `hidden` flag would drop an upcoming card from `fitView`, and the camera would
            // then move at every step.
            visibility: upcoming ? 'hidden' : 'visible',
            pointerEvents: slideDimmed ? 'none' : 'auto',
          },
        };
      })
    );
    setEdges((prev) =>
      prev.map((edge) => {
        const slideDimmed =
          reveal !== null && (!reveal.shown.has(edge.source) || !reveal.shown.has(edge.target));
        const hoverDimmed = hoverActive !== null && !hoverActive.edges.has(edge.id);
        const opacity = pickOpacity(slideDimmed, hoverDimmed);
        const isStandard = (edge.data?.kind ?? 'standard') === 'standard';
        return {
          ...edge,
          focusable: !slideDimmed,
          // Removes the line, its label, its button, and its moving dot together.
          hidden: reveal?.upcomingEdges.has(edge.id) ?? false,
          data: edge.data ? { ...edge.data, slideDimmed } : edge.data,
          style: { ...edge.style, opacity, pointerEvents: slideDimmed ? 'none' : 'auto' },
          // React Flow draws standard labels beside the path, so they need their own opacity.
          labelStyle: isStandard ? { ...edge.labelStyle, opacity } : edge.labelStyle,
          labelBgStyle: isStandard
            ? { ...edge.labelBgStyle, fillOpacity: Math.min(opacity, EDGE_LABEL_BG_OPACITY) }
            : edge.labelBgStyle,
        };
      })
    );
  }, [initial, reveal, hoverActive, setNodes, setEdges]);

  // Going full screen must not leave part of a slide outside the window.
  useEffect(() => {
    if (viewMode !== 'slides') return;
    const onResize = () => frameSlide(position.slide, 0);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [viewMode, position.slide, frameSlide]);

  const goToPosition = useCallback(
    (wanted: DeckPosition) => {
      if (!hasSlides) return;
      const next = clampPosition(slides, wanted);
      setDetail(null);
      setHoveredNodeId(null);
      setViewMode('slides');
      setPosition(next);
      frameSlide(next.slide, CAMERA_MOVE_MS);
    },
    [hasSlides, slides, frameSlide]
  );

  const showOverview = useCallback(() => {
    setHoveredNodeId(null);
    setViewMode('overview');
    frameOverview(CAMERA_MOVE_MS);
  }, [frameOverview]);

  // Fits again instead of restoring a stored camera, which a resized window would make wrong.
  const resetView = useCallback(() => {
    if (viewMode === 'slides') frameSlide(position.slide, CAMERA_MOVE_MS);
    else frameOverview(CAMERA_MOVE_MS);
  }, [viewMode, position.slide, frameSlide, frameOverview]);

  const goToSlide = useCallback((slide: number) => goToPosition({ slide, step: 0 }), [goToPosition]);

  // From Overview, the first press resumes the deck where the presenter left it.
  const moveBy = useCallback(
    (direction: 1 | -1) => {
      const next = viewMode === 'overview' ? position : movePosition(slides, position, direction);
      if (next) goToPosition(next);
    },
    [viewMode, position, slides, goToPosition]
  );

  const handleToggleSlideMode = useCallback(() => {
    setDetail(null);
    if (viewMode === 'slides') showOverview();
    else goToPosition(position);
  }, [viewMode, showOverview, goToPosition, position]);

  const handleFocusNode = useCallback(
    (nodeId: string) => {
      const node = activeDoc.nodes.find((n) => n.id === nodeId);
      if (!node) return;
      setDetail(buildNodeDetail(node));
      if (viewMode === 'slides') {
        const next = findNodePosition(nodeId, slides, position, activeDoc.nodes);
        if (next) setPosition(next);
        else setViewMode('overview');
      }
      moveCamera(viewMode === 'slides' ? 'slide' : 'overview', [nodeId], { maxZoom: 1.25, duration: CAMERA_MOVE_MS });
    },
    [activeDoc, viewMode, slides, position, moveCamera]
  );

  const selectNode = useCallback(
    (nodeId: string) => {
      const node = activeDoc.nodes.find((n) => n.id === nodeId);
      if (node && (reveal === null || reveal.shown.has(nodeId))) setDetail(buildNodeDetail(node));
    },
    [activeDoc, reveal]
  );

  const selectEdge = useCallback(
    (edgeId: string) => {
      const edge = activeDoc.edges.find((e) => e.id === edgeId);
      const isShown =
        edge && (reveal === null || (reveal.shown.has(edge.source) && reveal.shown.has(edge.target)));
      if (isShown) setDetail(buildEdgeDetail(edge, activeDoc.nodes));
    },
    [activeDoc, reveal]
  );

  // Runs before the click reaches its target, so a click on another card closes the old details
  // and then opens the new ones. Keyboard presses count as clicks with `detail` 0 and keep the drawer.
  const handleOutsideClick = (event: ReactMouseEvent) => {
    const isInside = (event.target as Element).closest('[data-pmd-detail-drawer]');
    if (!isInside && event.detail > 0) setDetail(null);
  };

  // React Flow brings a focused card into view, but not a focused line.
  const handleCanvasFocus = (event: ReactFocusEvent) => {
    const target = event.target as Element;
    const canvas = canvasRef.current?.getBoundingClientRect();
    if (!canvas || !target.matches('.react-flow__edge:focus-visible')) return;
    const line = target.getBoundingClientRect();
    const x = line.left + line.width / 2;
    const y = line.top + line.height / 2;
    if (x > canvas.left && x < canvas.right && y > canvas.top && y < canvas.bottom) return;
    const view = getViewport();
    void setViewport({
      x: view.x + canvas.left + canvas.width / 2 - x,
      y: view.y + canvas.top + canvas.height / 2 - y,
      zoom: view.zoom,
    });
  };

  // React Flow only selects on Enter and Space, so the canvas opens the details itself.
  const handleCanvasKeyDown = (event: ReactKeyboardEvent) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const target = event.target as Element;
    const id = target.getAttribute('data-id');
    if (!id) return;
    if (target.classList.contains('react-flow__node')) selectNode(id);
    else if (target.classList.contains('react-flow__edge')) selectEdge(id);
    else return;
    event.preventDefault();
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      const run = (action: () => void) => {
        event.preventDefault();
        action();
      };
      const focusSearch = () => searchRef.current?.focus();

      if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === 'k') {
        run(focusSearch);
        return;
      }
      // Leave browser shortcuts such as Alt+Left and Cmd+0 alone.
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      if (event.key === 'Escape') {
        if (openPopup) run(() => setOpenPopup(null));
        else if (detail) run(() => setDetail(null));
        else if (showEditLayout) run(() => setShowEditLayout(false));
        else if (viewMode === 'slides') run(showOverview);
        return;
      }

      const active = document.activeElement;
      if (active?.matches('textarea, input:not([type="range"])')) return;
      if (event.key === '/') run(focusSearch);
      else if (event.key === '?') run(() => setOpenPopup((prev) => (prev === 'shortcuts' ? null : 'shortcuts')));
      else if (event.key === '0') run(showOverview);
      else if (event.key in ZOOM_KEYS) {
        // A held key would race to the limit, and a dropdown uses typed characters to find an option.
        if (event.repeat || active?.matches('select')) return;
        run(() => zoomStep(ZOOM_KEYS[event.key]));
      }
      else if (!hasSlides || ownsArrowKeys(active)) return;
      else if (event.key === 'ArrowRight') run(() => moveBy(1));
      else if (event.key === 'ArrowLeft') run(() => moveBy(-1));
      else if (event.key === 'Home') run(() => goToSlide(0));
      else if (event.key === 'End') run(() => goToSlide(slides.length - 1));
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [openPopup, detail, showEditLayout, hasSlides, viewMode, slides.length, goToSlide, moveBy, showOverview, zoomStep]);

  const contextValue = useMemo(
    () => ({
      animationsEnabled: isMotionOn,
      onSelectDetail: setDetail,
      onSelectEdge: selectEdge,
      onZoomStep: zoomStep,
      onShowOverview: showOverview,
      onFocusNode: handleFocusNode,
      onOpenDiagram: (id: string) => onOpenDiagram(id, true),
    }),
    [isMotionOn, selectEdge, zoomStep, showOverview, handleFocusNode, onOpenDiagram]
  );

  const activeSlide = viewMode === 'slides' ? slides[position.slide] : undefined;
  const liveAnnouncement = activeSlide
    ? [
        `Slide ${position.slide + 1} of ${slides.length}: ${activeSlide.title}`,
        activeSlide.steps ? `Step ${position.step + 1} of ${activeSlide.steps.length}` : '',
        activeSlide.steps?.[position.step]?.caption ?? activeSlide.caption ?? '',
      ]
        .filter(Boolean)
        .join('. ')
    : '';
  const returnTitle = returnTo ? getDiagramTitle(returnTo) : null;
  // A link from outside lands on one diagram with no history, so offer the way to the first one.
  const [homeDoc] = REGISTERED_DIAGRAMS;
  const showHome = !returnTitle && activeDoc.id !== homeDoc.id;

  return (
    <InteractionContext.Provider value={contextValue}>
      <div
        onClickCapture={handleOutsideClick}
        className={[
          'flex h-full w-full flex-col overflow-hidden bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100',
          isMotionOn ? '' : 'pmd-paused',
        ].join(' ')}
      >
        <div className="sr-only" aria-live="polite" data-pmd-live-region="true">
          {liveAnnouncement}
        </div>

        <header className="relative z-30 flex min-h-12 shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-slate-200 bg-white px-4 py-2 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex min-w-0 flex-1 basis-80 items-center gap-3">
            <span className="flex shrink-0 items-center gap-2">
              <span
                className="flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-2xs"
                aria-hidden="true"
              >
                {BrandIcon}
              </span>
              <span className="text-sm font-bold tracking-tight">
                <span className="text-slate-900 dark:text-slate-100">Present</span>
                <span className="text-blue-600 dark:text-blue-400">My</span>
                <span className="text-slate-900 dark:text-slate-100">Diagrams</span>
              </span>
            </span>
            <span className="h-4 w-px bg-slate-200 dark:bg-slate-700" aria-hidden="true" />
            <label
              htmlFor="pmd-diagram-select"
              className="hidden shrink-0 text-xs font-medium text-slate-600 sm:inline dark:text-slate-400"
            >
              Diagrams
            </label>
            <select
              id="pmd-diagram-select"
              aria-label="Select diagram"
              title="Choose a diagram"
              value={activeDoc.id}
              {...switcherBlur.props}
              onChange={(e) => {
                onOpenDiagram(e.target.value);
                switcherBlur.afterChange(e.currentTarget);
              }}
              className="min-w-0 max-w-72 truncate rounded-md border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-800 focus-visible:border-blue-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
            >
              {REGISTERED_DIAGRAMS.map((doc) => (
                <option key={doc.id} value={doc.id}>
                  {doc.title}
                </option>
              ))}
            </select>
            {activeDoc.subtitle ? (
              <span className="hidden min-w-0 truncate text-xs text-slate-600 xl:inline dark:text-slate-400">
                {activeDoc.subtitle}
              </span>
            ) : null}
          </div>

          <div className="flex max-w-full items-center">
            <NodeSearch key={activeDoc.id} nodes={activeDoc.nodes} inputRef={searchRef} />
          </div>
        </header>

        <main className="relative flex min-h-0 flex-1">
          <div
            ref={canvasRef}
            tabIndex={-1}
            onFocus={handleCanvasFocus}
            onKeyDown={handleCanvasKeyDown}
            className="@container relative h-full min-w-0 flex-1 outline-none"
          >
            <ReactFlow
              // Without this, React Flow 13 follows the computer's theme when the reader picks light.
              forceColorMode={resolvedTheme}
              // A selected card must not lift its lines above the other cards.
              elevateEdgesOnSelect={false}
              nodes={nodes}
              edges={edges}
              nodeTypes={nodeTypes}
              edgeTypes={edgeTypes}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onNodeClick={(_, node) => selectNode(node.id)}
              onEdgeClick={(_, edge) => selectEdge(edge.id)}
              onNodeMouseEnter={(_, node) => {
                if (performance.now() < suppressHoverUntilRef.current) return;
                if (node.data.kind !== 'labeledGroup') setHoveredNodeId(node.id);
              }}
              onNodeMouseLeave={() => setHoveredNodeId(null)}
              onPaneClick={() => setOpenPopup(null)}
              onDoubleClick={zoomAtPointer}
              zoomOnDoubleClick={false}
              // Arrow keys always move the deck, so a presenter never shifts a selected card by accident.
              disableKeyboardA11y={hasSlides}
              ariaLabelConfig={ARIA_LABEL_CONFIG}
              // The viewer changes nothing in the file, so readers cannot delete or connect anything.
              deleteKeyCode={null}
              nodesConnectable={false}
              minZoom={MIN_ZOOM}
              maxZoom={MAX_ZOOM}
            >
              <Background
                variant={BackgroundVariant.Dots}
                gap={18}
                size={1}
                color="var(--pmd-grid-dot)"
              />
              {showMiniMap ? (
                <MiniMap
                  pannable
                  zoomable
                  nodeColor={(n) => {
                    const data = n.data as AppNode['data'];
                    if (data.kind === 'labeledGroup') return 'var(--pmd-minimap-group)';
                    return getToneStyle(data.tone).stroke;
                  }}
                  className="!mb-[72px] !border !border-slate-200 !bg-white/90 dark:!border-slate-700 dark:!bg-slate-900/90"
                />
              ) : null}
              {returnTitle ? (
                <Panel position="top-left">
                  <button
                    type="button"
                    data-pmd-back="true"
                    title={`Go back to ${returnTitle}`}
                    onClick={() => window.history.back()}
                    className="inline-flex max-w-80 items-center gap-1.5 rounded-full border border-slate-900 bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white shadow-md transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200 dark:focus-visible:ring-offset-slate-950"
                  >
                    {BackArrowIcon}
                    <span className="truncate">Back to {returnTitle}</span>
                  </button>
                </Panel>
              ) : null}
              {showHome ? (
                <Panel position="top-left">
                  <button
                    type="button"
                    data-pmd-home="true"
                    title={`Open ${homeDoc.title}`}
                    onClick={() => onOpenDiagram(homeDoc.id)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-900 bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white shadow-md transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200 dark:focus-visible:ring-offset-slate-950"
                  >
                    {BackArrowIcon}
                    <span>{homeDoc.id === EXAMPLE_HUB_ID ? 'All examples' : 'Home'}</span>
                  </button>
                </Panel>
              ) : null}
              <Panel
                position="bottom-left"
                // An open popup must stay above the slide title and the slide bar in a low window.
                className={`flex flex-col items-start gap-1.5 ${openPopup === 'about' || openPopup === 'shortcuts' ? '!z-20' : ''}`}
              >
                {openPopup === 'about' ? <AboutPanel onClose={() => setOpenPopup(null)} /> : null}
                {openPopup === 'shortcuts' ? <ShortcutsPanel onClose={() => setOpenPopup(null)} /> : null}

                <div className="flex items-center gap-2 rounded-md border border-slate-200 bg-white/95 px-2 py-1.5 shadow-xs dark:border-slate-700 dark:bg-slate-900/95">
                  {/* On a narrow canvas (or beside the open DetailDrawer) the slider would run into the slide bar. */}
                  <div className="hidden items-center gap-2 @min-[1220px]:flex">
                    <ZoomSlider />
                    {BAR_DIVIDER}
                  </div>
                  <ZoomSelect />
                  {BAR_DIVIDER}
                  <button
                    type="button"
                    aria-label="Toggle keyboard shortcuts"
                    title="Show keyboard and mouse shortcuts (?)"
                    aria-expanded={openPopup === 'shortcuts'}
                    onClick={() => setOpenPopup((prev) => (prev === 'shortcuts' ? null : 'shortcuts'))}
                    className={`${BAR_BUTTON} ${openPopup === 'shortcuts' ? PRESSED_BUTTON : QUIET_BUTTON}`}
                  >
                    ?
                  </button>
                  <button
                    type="button"
                    aria-label="Toggle about panel"
                    title="Show the creator, version, and licenses"
                    aria-expanded={openPopup === 'about'}
                    onClick={() => setOpenPopup((prev) => (prev === 'about' ? null : 'about'))}
                    className={`${BAR_BUTTON} ${openPopup === 'about' ? PRESSED_BUTTON : QUIET_BUTTON}`}
                  >
                    i
                  </button>
                </div>
              </Panel>
              <Panel
                position="bottom-right"
                // Sits above React Flow's attribution link; opens Settings right-aligned above the bar.
                className={`flex flex-col items-end gap-1.5 !mb-6 ${openPopup === 'settings' ? '!z-20' : ''}`}
              >
                {openPopup === 'settings' ? (
                  <SettingsPanel
                    preference={preference}
                    isMotionOn={isMotionOn}
                    showEditLayout={showEditLayout}
                    onCycleTheme={cyclePreference}
                    onToggleMotion={() => setMotionChoice(!isMotionOn)}
                    onToggleEditLayout={() => setShowEditLayout((prev) => !prev)}
                    onClose={() => setOpenPopup(null)}
                  />
                ) : null}
                <div
                  data-pmd-right-bar="true"
                  className="flex items-center gap-2 rounded-md border border-slate-200 bg-white/95 px-2 py-1.5 shadow-xs dark:border-slate-700 dark:bg-slate-900/95"
                >
                  <button
                    type="button"
                    data-pmd-map="true"
                    title={showMiniMap ? 'Hide the small map' : 'Show a small map of the whole diagram'}
                    aria-pressed={showMiniMap}
                    onClick={() => setMiniMapChoice(!showMiniMap)}
                    className={`${BAR_BUTTON} ${showMiniMap ? PRESSED_BUTTON : QUIET_BUTTON}`}
                  >
                    Map
                  </button>
                  {BAR_DIVIDER}
                  <button
                    type="button"
                    data-pmd-settings="true"
                    aria-label="Toggle viewer settings"
                    title="Open theme, motion, and layout settings"
                    aria-expanded={openPopup === 'settings'}
                    onClick={() => setOpenPopup((prev) => (prev === 'settings' ? null : 'settings'))}
                    className={`relative ${BAR_BUTTON} ${openPopup === 'settings' ? PRESSED_BUTTON : QUIET_BUTTON}`}
                  >
                    {SettingsIcon}
                    {!isMotionOn || showEditLayout ? (
                      <span
                        className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-amber-500 ring-2 ring-white dark:ring-slate-900"
                        aria-hidden="true"
                      />
                    ) : null}
                  </button>
                </div>
              </Panel>
              {hasSlides ? (
                <SlideControls
                  slides={slides}
                  position={position}
                  viewMode={viewMode}
                  hasBackButton={returnTitle !== null || showHome}
                  onPrev={() => moveBy(-1)}
                  onNext={() => moveBy(1)}
                  onToggleMode={handleToggleSlideMode}
                  onFocusActive={() => goToPosition(position)}
                  onSelectSlide={goToSlide}
                />
              ) : null}
            </ReactFlow>
            <MarqueeZoom
              canvasRef={canvasRef}
              onFrameArea={frameArea}
              onReset={resetView}
            />
            {showEditLayout ? <EditLayoutPanel key={activeDoc.id} onClose={() => setShowEditLayout(false)} /> : null}
          </div>
          <DetailDrawer payload={detail} onClose={() => setDetail(null)} />
        </main>
      </div>
    </InteractionContext.Provider>
  );
}

/**
 * Chooses the location for the current address, or the first diagram by number.
 *
 * @returns Requested location, or `null` when no diagram is bundled.
 */
function readRequest(): ViewerLocation | null {
  const [fallback] = REGISTERED_DIAGRAMS;
  if (!fallback) return null;
  return readLocation(REGISTERED_DIAGRAMS) ?? getDefaultLocation(fallback);
}

/**
 * Root application component connecting browser history to the workspace.
 *
 * @returns The {@link DiagramWorkspace}, or a short message when `030-diagrams/` holds no diagram.
 */
export function App() {
  const [request, setRequest] = useState(readRequest);
  const [returnTo, setReturnTo] = useState(readReturnTo);

  // Covers Back, Forward, and an address that the reader edits by hand.
  useEffect(() => {
    const onPopState = () => {
      setRequest(readRequest());
      setReturnTo(readReturnTo());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const currentId = request?.diagramId ?? null;
  const openDiagram = useCallback(
    (id: string, viaLink = false) => {
      const doc = REGISTERED_DIAGRAMS.find((candidate) => candidate.id === id);
      if (!doc) return;
      const next = getDefaultLocation(doc);
      const nextReturnTo = viaLink ? currentId : null;
      writeLocation('push', next, nextReturnTo);
      setRequest(next);
      setReturnTo(nextReturnTo);
    },
    [currentId]
  );

  if (!request) {
    return (
      <div className="flex h-full items-center justify-center p-8 text-sm text-slate-600 dark:text-slate-300">
        This page holds no diagrams.
      </div>
    );
  }

  return (
    <ReactFlowProvider>
      <DiagramWorkspace request={request} returnTo={returnTo} onOpenDiagram={openDiagram} />
    </ReactFlowProvider>
  );
}
