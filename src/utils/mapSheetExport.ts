import {
  SOI_A4_VIEWBOX,
  SOI_ATTRIBUTION,
  SOI_GRATICULE_PATHS,
  SOI_ISLAND_PATHS,
  SOI_MAINLAND_PATH,
  SOI_NEATLINE,
  SOI_RIVER_PATHS,
  SOI_STATE_BOUNDARY_PATHS,
} from '../data/officialIndiaMap';
import { coordsToSvgPath } from '../data/mapData';
import { MapLocationItem } from '../types';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export interface SheetExportOptions {
  variant: 'blank' | 'labelled' | 'pinned-blank';
  title: string;
  locations: MapLocationItem[];
  includeStates: boolean;
  includeRivers: boolean;
}

/**
 * Builds a standalone, inline-styled Survey of India A4 SVG document
 * so downloaded practice sheets render identically in any browser, PDF printer, or vector editor.
 */
export function buildSurveyOfIndiaSvgSheet(opts: SheetExportOptions): string {
  const { variant, title, locations, includeStates, includeRivers } = opts;

  const statePathsXml = includeStates
    ? SOI_STATE_BOUNDARY_PATHS.map((d) => `<path d="${d}" />`).join('')
    : '';

  const riverPathsXml = includeRivers
    ? SOI_RIVER_PATHS.map((d) => `<path d="${d}" />`).join('')
    : '';

  const gratPathsXml = SOI_GRATICULE_PATHS.map((d) => `<path d="${d}" />`).join('');
  const islandPathsXml = SOI_ISLAND_PATHS.map((d) => `<path d="${d}" />`).join('');

  const regionsXml =
    variant === 'labelled'
      ? locations
          .filter((l) => l.regionPolygons && l.regionPolygons.length > 0)
          .map((loc) =>
            loc
              .regionPolygons!.map(
                (poly) =>
                  `<path d="${coordsToSvgPath(poly, true)}" fill="${loc.regionColor || '#16a34a'}" fill-opacity="0.22" stroke="${loc.regionColor || '#16a34a'}" stroke-opacity="0.65" stroke-width="0.6" />`
              )
              .join('')
          )
          .join('')
      : '';

  const markersXml =
    variant === 'blank'
      ? ''
      : locations
          .map((loc, idx) => {
            const code = idx < 26 ? String.fromCharCode(65 + idx) : String(idx + 1);
            const shortName = escapeXml(loc.name.split(' (')[0]);
            const label = variant === 'pinned-blank' ? code : `${code}. ${shortName}`;
            const boxW =
              variant === 'pinned-blank'
                ? Math.max(12, code.length * 6 + 4)
                : Math.min(138, label.length * 4.5 + 8);
            const pinColor = loc.subject === 'history' ? '#b45309' : '#047857';

            return `<g transform="translate(${loc.x},${loc.y})">
  <circle r="3.6" fill="${pinColor}" stroke="#ffffff" stroke-width="0.9" />
  <g transform="translate(5.5, 2)">
    <rect x="-2" y="-7.5" width="${boxW}" height="10.5" rx="2" fill="#ffffff" fill-opacity="0.92" stroke="#cbd5e1" stroke-width="0.5" />
    <text font-family="system-ui, -apple-system, sans-serif" font-size="7" font-weight="600" fill="#1c1917">${label}</text>
  </g>
</g>`;
          })
          .join('\n');

  // Student worksheet footer list inside the bottom A4 margin
  const listItems = locations.slice(0, 18);
  const footerRowsXml =
    variant === 'blank'
      ? `<text x="44" y="742" font-family="system-ui, sans-serif" font-size="8.5" font-weight="700" fill="#1c1917">Student Practice Sheet — Locate and label all prescribed CBSE 2026–27 items cleanly on the map above.</text>`
      : listItems
          .map((loc, idx) => {
            const col = idx % 3;
            const row = Math.floor(idx / 3);
            const code = idx < 26 ? String.fromCharCode(65 + idx) : String(idx + 1);
            const tx = 44 + col * 172;
            const ty = 736 + row * 10.5;
            const txt =
              variant === 'pinned-blank'
                ? `(${code}) ________________________________`
                : `(${code}) ${escapeXml(loc.name.split(' (')[0])} — ${escapeXml(loc.state)}`;
            return `<text x="${tx}" y="${ty}" font-family="system-ui, sans-serif" font-size="7.2" fill="#292524">${txt}</text>`;
          })
          .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="${SOI_A4_VIEWBOX}" width="210mm" height="297mm">
  <defs>
    <clipPath id="soi-land-clip">
      <path d="${SOI_MAINLAND_PATH}" />
    </clipPath>
  </defs>
  <rect x="0" y="0" width="595.5" height="842.26" fill="#ffffff" />
  <rect x="${SOI_NEATLINE.x}" y="${SOI_NEATLINE.y}" width="${SOI_NEATLINE.width}" height="${SOI_NEATLINE.height}" fill="#f4f8fb" stroke="#1c1917" stroke-width="1" />
  <text x="297.75" y="54" text-anchor="middle" font-family="Georgia, serif" font-size="14" font-weight="700" fill="#1c1917">${escapeXml(title)}</text>
  <text x="297.75" y="69" text-anchor="middle" font-family="monospace" font-size="8" fill="#57534e">CBSE Class 10 Social Science (Code 087 · 2026–27) · Scale 1:16,000,000</text>
  <g stroke="#94a3b8" stroke-opacity="0.35" stroke-width="0.4" fill="none">${gratPathsXml}</g>
  <g font-family="monospace" font-size="8.5" fill="#64748b" letter-spacing="2">
    <text x="58" y="562">ARABIAN SEA</text>
    <text x="348" y="540">BAY OF BENGAL</text>
    <text x="210" y="716">INDIAN OCEAN</text>
  </g>
  <path d="${SOI_MAINLAND_PATH}" fill="#faf8f4" stroke="none" />
  <g clip-path="url(#soi-land-clip)">${regionsXml}</g>
  ${includeRivers ? `<g clip-path="url(#soi-land-clip)" stroke="#0284c7" stroke-opacity="0.7" fill="none" stroke-width="0.65">${riverPathsXml}</g>` : ''}
  ${includeStates ? `<g stroke="#78716c" stroke-opacity="0.65" fill="none" stroke-width="0.5">${statePathsXml}</g>` : ''}
  <path d="${SOI_MAINLAND_PATH}" fill="none" stroke="#1c1917" stroke-width="1" stroke-linejoin="round" />
  <g fill="#faf8f4" stroke="#1c1917" stroke-width="0.5" stroke-linejoin="round">${islandPathsXml}</g>
  ${markersXml}
  <line x1="40" y1="723" x2="555" y2="723" stroke="#d6d3d1" stroke-width="0.6" />
  ${footerRowsXml}
  <text x="42" y="803" font-family="monospace" font-size="6.8" fill="#57534e">${escapeXml(SOI_ATTRIBUTION)}</text>
</svg>`;
}

export function triggerSvgDownload(svgString: string, filename: string): void {
  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
