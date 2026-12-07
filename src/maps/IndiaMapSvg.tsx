import React from 'react';
import { geoToSvg } from '../data/mapData';
import { MapLocationItem } from '../types';

// Real geographic (lat, lon) outline vertices for India mainland + Sri Lanka reference + islands
// Passed through geoToSvg so every city/dam/port/plant aligns accurately on the coastline & interior.
const INDIA_MAINLAND_COORDS: [number, number][] = [
  [35.5, 74.0], [36.8, 74.8], [37.1, 75.8], [36.0, 77.6], [35.4, 78.6], [34.2, 79.2],
  [32.6, 78.9], [31.5, 79.1], [30.2, 80.9], [28.8, 80.1], [27.5, 83.2], [26.6, 85.5],
  [26.5, 88.1], [27.9, 88.2], [27.1, 88.9], [26.8, 89.8], [26.8, 91.8], [27.9, 92.6],
  [29.1, 94.8], [29.2, 96.2], [28.0, 97.4], [27.1, 96.4], [26.1, 95.3], [25.0, 94.6],
  [23.8, 94.1], [22.0, 93.1], [23.8, 92.3], [24.2, 91.3], [25.1, 92.1], [25.2, 90.0],
  [26.1, 89.8], [25.4, 88.9], [23.8, 88.8], [21.8, 88.9], [21.6, 87.9], [20.7, 86.9],
  [19.8, 85.9], [18.5, 84.3], [17.7, 83.3], [16.5, 82.2], [15.5, 80.2], [13.5, 80.3],
  [11.9, 79.8], [10.3, 79.8], [9.2, 79.2], [8.1, 77.5], [8.5, 76.9], [9.9, 76.2],
  [11.8, 75.4], [13.0, 74.8], [15.4, 73.8], [17.3, 73.2], [19.1, 72.8], [20.9, 72.8],
  [21.7, 72.2], [20.7, 70.9], [21.6, 69.6], [22.9, 68.8], [23.7, 68.5], [24.2, 70.6],
  [24.9, 71.1], [26.8, 69.6], [28.0, 70.4], [29.9, 73.9], [31.6, 74.6], [32.6, 74.4],
  [33.8, 73.9], [34.7, 73.8], [35.5, 74.0],
];

const ANDAMAN_COORDS: [number, number][] = [
  [13.5, 92.9], [12.5, 92.8], [11.6, 92.7], [10.6, 92.5], [9.1, 92.8], [7.0, 93.8],
];

const LAKSHADWEEP_COORDS: [number, number][] = [
  [11.2, 72.7], [10.6, 72.6], [10.1, 73.6], [8.3, 73.0],
];

const STATE_LINES: [number, number][][] = [
  // Tropic of Cancer 23.5 N
  [[23.5, 68.4], [23.5, 92.5]],
  // Rough regional dividers for visual orientation
  [[32.3, 75.5], [30.1, 77.6], [28.5, 77.2], [27.0, 77.6]],
  [[24.5, 71.2], [24.5, 75.8], [22.2, 74.2], [20.5, 72.8]],
  [[22.0, 74.2], [21.4, 80.5], [22.4, 84.0], [21.9, 87.6]],
  [[19.2, 73.0], [18.5, 77.5], [16.5, 79.8], [15.5, 80.2]],
  [[15.4, 73.9], [14.2, 77.5], [12.8, 78.6], [11.2, 76.8]],
];

function toPath(coords: [number, number][], close = true): string {
  const pts = coords.map(([lat, lon]) => geoToSvg(lat, lon));
  return pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ') + (close ? ' Z' : '');
}

interface IndiaMapSvgProps {
  locations: MapLocationItem[];
  selectedId?: string | null;
  highlightedId?: string | null;
  correctId?: string | null;
  wrongId?: string | null;
  showLabels?: boolean;
  onSelectLocation?: (loc: MapLocationItem) => void;
}

export const IndiaMapSvg: React.FC<IndiaMapSvgProps> = ({
  locations,
  selectedId,
  highlightedId,
  correctId,
  wrongId,
  showLabels = false,
  onSelectLocation,
}) => {
  const mainlandPath = toPath(INDIA_MAINLAND_COORDS, true);

  return (
    <div className="relative w-full overflow-hidden rounded-2xl border border-stone-200 dark:border-stone-800 bg-[#F2F6F8] dark:bg-[#191E22]">
      <svg
        viewBox="0 0 800 900"
        className="w-full h-auto max-h-[680px] select-none"
        role="img"
        aria-label="Interactive Map of India for CBSE Class 10 History and Geography Map Work"
      >
        {/* Subtle graticule grid */}
        <g className="stroke-sky-900/10 dark:stroke-sky-200/10" strokeWidth="1">
          {[150, 260, 370, 480, 590, 700].map((x) => (
            <line key={`v-${x}`} x1={x} y1={20} x2={x} y2={880} strokeDasharray="4 4" />
          ))}
          {[140, 260, 380, 500, 620, 740].map((y) => (
            <line key={`h-${y}`} x1={40} y1={y} x2={760} y2={y} strokeDasharray="4 4" />
          ))}
        </g>

        {/* Sea Labels */}
        <text
          x="130"
          y="690"
          className="fill-sky-900/35 dark:fill-sky-200/30 font-mono text-[13px] tracking-widest uppercase"
        >
          Arabian Sea
        </text>
        <text
          x="490"
          y="665"
          className="fill-sky-900/35 dark:fill-sky-200/30 font-mono text-[13px] tracking-widest uppercase"
        >
          Bay of Bengal
        </text>
        <text
          x="295"
          y="878"
          className="fill-sky-900/35 dark:fill-sky-200/30 font-mono text-[13px] tracking-widest uppercase"
        >
          Indian Ocean
        </text>

        {/* India Mainland Polygon */}
        <path
          d={mainlandPath}
          className="fill-[#FAF8F4] dark:fill-[#26231E] stroke-stone-700 dark:stroke-stone-400"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />

        {/* Subtle internal state/Tropic reference lines */}
        {STATE_LINES.map((line, i) => (
          <path
            key={i}
            d={toPath(line, false)}
            fill="none"
            className={i === 0 ? 'stroke-amber-600/35 dark:stroke-amber-400/30' : 'stroke-stone-400/35 dark:stroke-stone-600/40'}
            strokeWidth={i === 0 ? '1.2' : '1'}
            strokeDasharray={i === 0 ? '6 4' : '3 3'}
          />
        ))}

        {/* Islands */}
        {ANDAMAN_COORDS.map(([lat, lon], idx) => {
          const p = geoToSvg(lat, lon);
          return (
            <circle
              key={`an-${idx}`}
              cx={p.x}
              cy={p.y}
              r={4.5}
              className="fill-[#FAF8F4] dark:fill-[#26231E] stroke-stone-700 dark:stroke-stone-400"
              strokeWidth="1.5"
            />
          );
        })}
        {LAKSHADWEEP_COORDS.map(([lat, lon], idx) => {
          const p = geoToSvg(lat, lon);
          return (
            <circle
              key={`lk-${idx}`}
              cx={p.x}
              cy={p.y}
              r={3}
              className="fill-[#FAF8F4] dark:fill-[#26231E] stroke-stone-700 dark:stroke-stone-400"
              strokeWidth="1.2"
            />
          );
        })}

        {/* Prescribed Location Markers */}
        {locations.map((loc) => {
          const isSelected = selectedId === loc.id;
          const isHighlighted = highlightedId === loc.id;
          const isCorrect = correctId === loc.id;
          const isWrong = wrongId === loc.id;

          let fillClass =
            loc.subject === 'history'
              ? 'fill-amber-600 dark:fill-amber-400'
              : 'fill-emerald-600 dark:fill-emerald-400';

          if (isCorrect) fillClass = 'fill-emerald-600';
          else if (isWrong) fillClass = 'fill-red-600';
          else if (isHighlighted || isSelected) fillClass = 'fill-sky-600 dark:fill-sky-400';

          const r = isHighlighted || isSelected || isCorrect || isWrong ? 9 : 6;

          return (
            <g
              key={loc.id}
              transform={`translate(${loc.x}, ${loc.y})`}
              onClick={() => onSelectLocation?.(loc)}
              className={onSelectLocation ? 'cursor-pointer' : ''}
            >
              {(isHighlighted || isSelected) && (
                <circle
                  r={16}
                  className="fill-sky-500/20 stroke-sky-600 dark:stroke-sky-400"
                  strokeWidth="1.5"
                />
              )}
              <circle r={r} className={`${fillClass} stroke-white dark:stroke-[#1c1a17]`} strokeWidth="2" />
              {(showLabels || isSelected || isCorrect) && (
                <g transform="translate(11, 4)">
                  <rect
                    x="-3"
                    y="-12"
                    width={Math.min(180, loc.name.length * 6.5 + 10)}
                    height="17"
                    rx="4"
                    className="fill-white/90 dark:fill-[#141210]/90 stroke-stone-300 dark:stroke-stone-700"
                    strokeWidth="0.8"
                  />
                  <text className="fill-stone-900 dark:fill-stone-100 text-[11px] font-semibold">
                    {loc.name.split(' (')[0]}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
};
