/**
 * Structured entity/table node (`databaseSchema`) with typed rows and field handles.
 *
 * Renders a two-line header (title/tag/status row plus subtitle) above fixed-height
 * monospace field rows with optional `<field>-in` and `<field>-out` handles so
 * edges attach directly to specific columns. Uses `overflow-hidden` on the card
 * frame so row dividers follow the rounded corners.
 */
import { useState } from 'react';
import { Handle, Position } from '@xyflow/react';
import type { NodeProps } from '@xyflow/react';
import type { AppNode } from './BaseCardNode';
import { getPillPadding } from '../cardMetrics.mjs';
import { getToneStyle } from '../tones';
import { BaseNodeFrame, NodeAppendix, NodeDiagramLink, NodeTooltip, StatusIndicator } from './nodeUtilities';
import { renderNodeHandles } from './handles';

/**
 * Renders one table card with a row for each field.
 *
 * @param props.data - Node specification whose `fields` become rows and column ports.
 * @param props.selected - Whether the reader selected this card.
 */
export function DatabaseSchemaNode({ data, selected }: NodeProps<AppNode>) {
  const [hovered, setHovered] = useState(false);
  const toneStyle = getToneStyle(data.tone);
  const fields = data.fields ?? [];
  const pad = getPillPadding(data.handles);
  const sidePadding = { paddingLeft: pad.left || 12, paddingRight: pad.right || 12 };

  return (
    <div
      className="relative h-full w-full"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      data-pmd-node={data.id}
    >
      <NodeTooltip text={data.tooltip} visible={hovered && !selected} />
      <NodeAppendix appendix={data.appendix} tone={data.tone} belowLink={Boolean(data.opensDiagram)} />
      <BaseNodeFrame tone={data.tone} selected={selected} className="overflow-hidden">
        <div
          data-pmd-card-body="true"
          style={{ paddingBottom: pad.bottom }}
          className="flex h-full flex-col overflow-hidden"
        >
          <div
            style={{ ...sidePadding, paddingTop: 8 + pad.top }}
            className={[
              'border-b pb-2',
              toneStyle.border,
              toneStyle.headerBg,
            ].join(' ')}
          >
            <div className="flex items-center justify-between gap-2">
              <div
                data-pmd-no-truncate="table title"
                className={['truncate font-mono text-[13px] font-bold', toneStyle.headerText].join(' ')}
              >
                {data.title}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {data.tag ? (
                  <span
                    className={[
                      'rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase',
                      toneStyle.badgeBg,
                      toneStyle.badgeText,
                    ].join(' ')}
                  >
                    {data.tag}
                  </span>
                ) : null}
                <StatusIndicator status={data.status} />
              </div>
            </div>
            {data.subtitle ? (
              <div data-pmd-no-truncate="table subtitle" className="mt-0.5 truncate text-[11px] text-slate-600 dark:text-slate-300">{data.subtitle}</div>
            ) : null}
          </div>

          <div className="flex-1 divide-y divide-slate-100 bg-white dark:divide-slate-700/80 dark:bg-slate-800">
            {fields.map((field) => (
              <div
                key={field.name}
                style={sidePadding}
                className="relative flex h-[30px] items-center justify-between gap-3 font-mono text-[12px]"
              >
                {(field.handle === 'target' || field.handle === 'both') && (
                  <Handle
                    id={`${field.name}-in`}
                    type="target"
                    position={Position.Left}
                    style={{
                      backgroundColor: 'var(--pmd-handle-bg)',
                      border: `2px solid ${toneStyle.stroke}`,
                    }}
                  />
                )}
                <span data-pmd-no-truncate="field name" className="truncate font-medium text-slate-800 dark:text-slate-100">{field.name}</span>
                <span className="shrink-0 text-[11px] text-slate-600 dark:text-slate-400">{field.type}</span>
                {(field.handle === 'source' || field.handle === 'both') && (
                  <Handle
                    id={`${field.name}-out`}
                    type="source"
                    position={Position.Right}
                    style={{
                      backgroundColor: toneStyle.dot,
                      border: '2px solid var(--pmd-handle-bg)',
                    }}
                  />
                )}
              </div>
            ))}
          </div>
        </div>
        {data.handles && data.handles.length > 0
          ? renderNodeHandles(data.handles, data.title, data.tone, data.diagramDirection, data.hasEdges)
          : null}
      </BaseNodeFrame>
      <NodeDiagramLink diagramId={data.opensDiagram} tone={data.tone} />
    </div>
  );
}
