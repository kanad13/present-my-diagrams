/**
 * Plain-text bulleted card node (`textCard`) for slide-camera decks and notes.
 *
 * Renders concise, wrapped bullet items with pure Tailwind CSS typography and
 * zero Markdown dependencies. Exposes `data-pmd-card-body="true"` so the
 * visual check can find clipped text.
 */
import { useState } from 'react';
import type { NodeProps } from '@xyflow/react';
import type { AppNode } from './BaseCardNode';
import { getPillPadding } from '../cardMetrics.mjs';
import { getToneStyle } from '../tones';
import { renderNodeHandles } from './handles';
import { BaseNodeFrame, NodeAppendix, NodeDiagramLink, NodeTooltip, StatusIndicator } from './nodeUtilities';

/**
 * Renders one card of plain-text bullets.
 *
 * @param props.data - Node specification whose `items` become bullets.
 * @param props.selected - Whether the reader selected this card.
 */
export function TextCardNode({ data, selected }: NodeProps<AppNode>) {
  const [hovered, setHovered] = useState(false);
  const toneStyle = getToneStyle(data.tone);
  const pad = getPillPadding(data.handles);
  const items = data.items ?? [];

  return (
    <div
      className="relative h-full w-full"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      data-pmd-node={data.id}
    >
      <NodeTooltip text={data.tooltip} visible={hovered && !selected} />
      <NodeAppendix appendix={data.appendix} tone={data.tone} belowLink={Boolean(data.opensDiagram)} />
      <BaseNodeFrame tone={data.tone} selected={selected}>
        <div
          data-pmd-card-body="true"
          style={{
            paddingLeft: pad.left || 16,
            paddingRight: pad.right || 16,
            paddingTop: 14 + pad.top,
            paddingBottom: 14 + pad.bottom,
          }}
          className="flex h-full flex-col gap-2 overflow-hidden"
        >
          {data.tag || (data.status && data.status !== 'none') ? (
            <div className="flex items-start justify-between gap-2">
              {data.tag ? (
                <span
                  className={[
                    'inline-block rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide',
                    toneStyle.badgeBg,
                    toneStyle.badgeText,
                  ].join(' ')}
                >
                  {data.tag}
                </span>
              ) : (
                <span />
              )}
              <StatusIndicator status={data.status} />
            </div>
          ) : null}

          <div className="min-w-0 border-b border-slate-100 pb-2 dark:border-slate-700">
            <div className="break-words text-[15px] font-bold leading-tight text-slate-900 dark:text-slate-50">
              {data.title}
            </div>
            {data.subtitle ? (
              <div className="mt-1 break-words text-[12px] leading-snug text-slate-600 dark:text-slate-400">
                {data.subtitle}
              </div>
            ) : null}
          </div>

          <ul className="space-y-1.5 text-[13px] leading-[1.45] text-slate-700 dark:text-slate-200">
            {items.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span
                  aria-hidden="true"
                  className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                  style={{ backgroundColor: toneStyle.stroke }}
                />
                <span className="min-w-0 break-words">{item}</span>
              </li>
            ))}
          </ul>
        </div>
        {renderNodeHandles(data.handles, data.title, data.tone, data.diagramDirection, data.hasEdges)}
      </BaseNodeFrame>
      <NodeDiagramLink diagramId={data.opensDiagram} tone={data.tone} />
    </div>
  );
}
