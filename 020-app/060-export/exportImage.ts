/**
 * Saves the current slide or diagram as an SVG or PNG file, inside the browser.
 *
 * No request leaves the page: the SVG downloads from a blob address, and the PNG is that SVG drawn
 * on a canvas from a data address, which the content security policy allows for images.
 */
import { buildSvg } from './buildSvg';
import type { SvgPicture } from './buildSvg';

export type ImageKind = 'png' | 'svg';

export interface ExportRequest {
  kind: ImageKind;
  diagramId: string;
  diagramTitle: string;
  isSlide: boolean;
  /** Zero-based slide and reveal step. */
  slide: number;
  step: number;
  /** True when the slide reveals in steps. */
  hasSteps: boolean;
}

const PNG_SCALE = 2; // Stays sharp when a slide or document stretches the picture.
const MAX_CANVAS_SIDE = 16000; // Current browsers refuse larger canvases.
const MAX_CANVAS_AREA = 120e6;

/** Names the file after the diagram, without its sorting number, then the slide and step. */
function fileName({ kind, diagramId, isSlide, slide, step, hasSteps }: ExportRequest) {
  const name = diagramId.replace(/^\d+-/, '');
  const place = isSlide ? `-slide-${slide + 1}${hasSteps ? `-step-${step + 1}` : ''}` : '';
  return `${name}${place}.${kind}`;
}

async function toPng({ text, width, height }: SvgPicture): Promise<Blob> {
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`;
  await image.decode();
  const scale = Math.min(
    PNG_SCALE,
    MAX_CANVAS_SIDE / Math.max(width, height),
    Math.sqrt(MAX_CANVAS_AREA / (width * height)),
  );
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The browser made no PNG'))), 'image/png'),
  );
}

/**
 * Builds the picture and starts the download.
 *
 * @returns The file name.
 * @throws When the browser cannot draw the picture.
 */
export async function exportImage(request: ExportRequest): Promise<string> {
  await document.fonts.ready;
  const picture = buildSvg(request.isSlide, request.diagramTitle);
  const blob =
    request.kind === 'svg' ? new Blob([picture.text], { type: 'image/svg+xml' }) : await toPng(picture);
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = fileName(request);
  document.body.append(link);
  link.click();
  link.remove();
  // Browsers read the address after the click returns, so free it later.
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  return link.download;
}
