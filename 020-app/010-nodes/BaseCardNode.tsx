/**
 * Standard rectangular process, service, or gateway card node (`baseCard`).
 *
 * Each side gets its own inner padding. A side with a labeled or button port gets
 * more, so a port label never covers the text of the card.
 */
import { useState } from 'react';
import type { Node, NodeProps } from '@xyflow/react';
import type { DiagramNodeSpec } from '../types';
import { getPillPadding } from '../cardMetrics.mjs';
import { getToneStyle } from '../tones';
import { renderNodeHandles } from './handles';
import { BaseNodeFrame, NodeAppendix, NodeDiagramLink, NodeTooltip, StatusIndicator } from './nodeUtilities';

export type FlowNodeData = DiagramNodeSpec & {
  diagramDirection: 'LR' | 'TB';
  hasEdges?: boolean;
  [key: string]: unknown;
};

export type AppNode = Node<FlowNodeData>;

/**
 * Renders one card with its status, copy, metric, and ports.
 *
 * @param props.data - Node specification plus the diagram direction, which places default ports.
 * @param props.selected - Whether the reader selected this card.
 */
export function BaseCardNode({ data, selected }: NodeProps<AppNode>) {
  const [hovered, setHovered] = useState(false);
  const toneStyle = getToneStyle(data.tone);
  const pad = getPillPadding(data.handles);
  const hasHeader = Boolean(data.tag || (data.status && data.status !== 'none'));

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
            paddingTop: 10 + pad.top,
            paddingBottom: 10 + pad.bottom,
          }}
          className={[
            'flex h-full flex-col gap-1.5 overflow-hidden',
            hasHeader || data.metric ? 'justify-between' : 'justify-center',
          ].join(' ')}
        >
          {hasHeader ? (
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

          <div className="min-w-0">
            <div className="break-words text-[14px] font-semibold leading-tight text-slate-900 dark:text-slate-50">
              {data.title}
            </div>
            {data.subtitle ? (
              <div className="mt-0.5 break-words text-[12px] leading-snug text-slate-600 dark:text-slate-300">
                {data.subtitle}
              </div>
            ) : null}
          </div>

          {data.metric ? (
            <div className="border-t border-slate-100 pt-1 font-mono text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300">
              {data.metric}
            </div>
          ) : null}
        </div>
        {renderNodeHandles(data.handles, data.title, data.tone, data.diagramDirection, data.hasEdges)}
      </BaseNodeFrame>
      <NodeDiagramLink diagramId={data.opensDiagram} tone={data.tone} />
    </div>
  );
}
