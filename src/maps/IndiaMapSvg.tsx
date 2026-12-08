import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Expand, Focus, Minimize2, Minus, Move, Plus, RotateCcw } from 'lucide-react';
import { coordsToSvgPath } from '../data/mapData';
import {
  SOI_A4_VIEWBOX,
  SOI_ATTRIBUTION,
  SOI_GRATICULE_PATHS,
  SOI_INTERACTIVE_VIEWBOX,
  SOI_ISLAND_PATHS,
  SOI_MAINLAND_PATH,
  SOI_NEATLINE,
  SOI_RIVER_PATHS,
  SOI_STATE_BOUNDARY_PATHS,
} from '../data/officialIndiaMap';
import { MapFeatureType, MapLocationItem } from '../types';

export interface IndiaMapSvgProps {
  locations: MapLocationItem[];
  selectedId?: string | null;
  highlightedId?: string | null;
  correctId?: string | null;
  wrongId?: string | null;
  revealedIds?: string[];
  showMarkers?: boolean;
  showLabels?: boolean;
  showSelectedLabel?: boolean;
  priorityId?: string | null;
  showStateBoundaries?: boolean;
  showRivers?: boolean;
  showGraticule?: boolean;
  showRegions?: boolean;
  blankMarkerTags?: Record<string, string>;
  onSelectLocation?: (loc: MapLocationItem) => void;
  svgRef?: React.RefObject<SVGSVGElement | null>;
  sheetTitle?: string;
  a4Frame?: boolean;
  interactiveControls?: boolean;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  focusTarget?: { id: string; nonce: number } | null;
  resetViewNonce?: number;
}

const DEFAULT_VB = SOI_INTERACTIVE_VIEWBOX;

function getFeatureColor(type: MapFeatureType, subject: 'history' | 'geography'): string {
  if (subject === 'history') return '#d97706'; // warm amber
  switch (type) {
    case 'dam':
      return '#0284c7'; // river blue
    case 'soil-region':
      return '#b45309'; // earth ochre
    case 'crop-region':
    case 'crop-state':
      return '#15803d'; // agrarian green
    case 'iron-mine':
    case 'coal-mine':
      return '#dc2626'; // mineral crimson
    case 'oil-field':
      return '#7c2d12'; // petroleum brown
    case 'thermal-plant':
      return '#ea580c'; // thermal orange
    case 'nuclear-plant':
      return '#9333ea'; // nuclear violet
    case 'cotton-centre':
    case 'steel-plant':
      return '#2563eb'; // industrial cobalt
    case 'stpi':
      return '#4f46e5'; // tech indigo
    case 'port':
      return '#0f766e'; // maritime teal
    case 'airport':
      return '#be185d'; // aviation rose
    default:
      return '#059669';
  }
}

interface GlyphProps {
  type: MapFeatureType;
  fill: string;
  scale: number;
}

const CartographicGlyph: React.FC<GlyphProps> = ({ type, fill, scale }) => {
  const s = scale;
  const stroke = '#ffffff';
  const sw = 1.15 * s;

  switch (type) {
    case 'history-centre':
      return (
        <polygon
          points={`0,${-5.2 * s} ${1.5 * s},${-1.6 * s} ${5.3 * s},${-1.6 * s} ${2.2 * s},${0.7 * s} ${3.4 * s},${4.5 * s} 0,${2.2 * s} ${-3.4 * s},${4.5 * s} ${-2.2 * s},${0.7 * s} ${-5.3 * s},${-1.6 * s} ${-1.5 * s},${-1.6 * s}`}
          fill={fill}
          stroke={stroke}
          strokeWidth={sw * 0.85}
          strokeLinejoin="round"
        />
      );
    case 'dam':
      return (
        <polygon
          points={`${-4.8 * s},${-3.4 * s} ${4.8 * s},${-3.4 * s} 0,${4.8 * s}`}
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
          strokeLinejoin="round"
        />
      );
    case 'iron-mine':
    case 'coal-mine':
    case 'oil-field':
      return (
        <polygon
          points={`0,${-4.8 * s} ${4.5 * s},0 0,${4.8 * s} ${-4.5 * s},0`}
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
          strokeLinejoin="round"
        />
      );
    case 'thermal-plant':
    case 'nuclear-plant':
      return (
        <g>
          <polygon
            points={`0,${-5 * s} ${4.6 * s},${3.6 * s} ${-4.6 * s},${3.6 * s}`}
            fill={fill}
            stroke={stroke}
            strokeWidth={sw}
            strokeLinejoin="round"
          />
          {type === 'nuclear-plant' && (
            <circle cx="0" cy={0.7 * s} r={1.3 * s} fill="#ffffff" />
          )}
        </g>
      );
    case 'cotton-centre':
    case 'steel-plant':
    case 'stpi':
      return (
        <rect
          x={-3.6 * s}
          y={-3.6 * s}
          width={7.2 * s}
          height={7.2 * s}
          rx={type === 'stpi' ? 1.8 * s : 0.6 * s}
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
        />
      );
    case 'port':
      return (
        <g>
          <circle cx="0" cy="0" r={4.6 * s} fill={fill} stroke={stroke} strokeWidth={sw} />
          <circle cx="0" cy="0" r={1.7 * s} fill="#ffffff" />
        </g>
      );
    case 'airport':
      return (
        <g>
          <circle cx="0" cy="0" r={4.8 * s} fill={fill} stroke={stroke} strokeWidth={sw} />
          <path
            d={`M${-2.5 * s},0 L${2.5 * s},0 M0,${-2.5 * s} L0,${2.5 * s}`}
            stroke="#ffffff"
            strokeWidth={1.3 * s}
            strokeLinecap="round"
          />
        </g>
      );
    case 'soil-region':
    case 'crop-region':
      return (
        <g>
          <circle
            cx="0"
            cy="0"
            r={5.2 * s}
            fill={fill}
            fillOpacity="0.9"
            stroke={stroke}
            strokeWidth={sw}
          />
          <circle
            cx="0"
            cy="0"
            r={7.8 * s}
            fill="none"
            stroke={fill}
            strokeWidth={0.9 * s}
            strokeDasharray={`${2 * s} ${1.5 * s}`}
          />
        </g>
      );
    default:
      return <circle cx="0" cy="0" r={4.2 * s} fill={fill} stroke={stroke} strokeWidth={sw} />;
  }
};

export const IndiaMapSvg: React.FC<IndiaMapSvgProps> = ({
  locations,
  selectedId,
  highlightedId,
  correctId,
  wrongId,
  revealedIds = [],
  showMarkers = true,
  showLabels = false,
  showSelectedLabel = true,
  priorityId = null,
  showStateBoundaries = true,
  showRivers = false,
  showGraticule = true,
  showRegions = true,
  blankMarkerTags,
  onSelectLocation,
  svgRef,
  sheetTitle,
  a4Frame = false,
  interactiveControls = true,
  isFullscreen = false,
  onToggleFullscreen,
  focusTarget,
  resetViewNonce,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [vb, setVb] = useState(DEFAULT_VB);
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    origX: DEFAULT_VB.x,
    origY: DEFAULT_VB.y,
  });

  const zoomFactor = DEFAULT_VB.w / vb.w;

  const clampViewBox = (x: number, y: number, w: number, h: number) => {
    const minW = 115;
    const maxW = 595.5;
    const clampedW = Math.max(minW, Math.min(maxW, w));
    const aspect = DEFAULT_VB.h / DEFAULT_VB.w;
    const clampedH = clampedW * aspect;
    const clampedX = Math.max(-40, Math.min(595.5 - clampedW + 40, x));
    const clampedY = Math.max(15, Math.min(842.26 - clampedH + 35, y));
    return { x: clampedX, y: clampedY, w: clampedW, h: clampedH };
  };

  const handleZoom = (factor: number, focalX?: number, focalY?: number) => {
    setVb((prev) => {
      const nextW = prev.w / factor;
      const clampedW = Math.max(115, Math.min(595.5, nextW));
      const actualFactor = prev.w / clampedW;
      const nextH = clampedW * (DEFAULT_VB.h / DEFAULT_VB.w);
      const cx = focalX ?? prev.x + prev.w / 2;
      const cy = focalY ?? prev.y + prev.h / 2;
      const nx = cx - (cx - prev.x) / actualFactor;
      const ny = cy - (cy - prev.y) / actualFactor;
      return clampViewBox(nx, ny, clampedW, nextH);
    });
  };

  const resetView = () => setVb(DEFAULT_VB);

  const focusSelected = () => {
    const targetId = highlightedId || selectedId || correctId;
    const target = locations.find((l) => l.id === targetId);
    if (!target) return;
    const w = 220;
    const h = w * (DEFAULT_VB.h / DEFAULT_VB.w);
    setVb(clampViewBox(target.x - w / 2, target.y - h / 2, w, h));
  };

  useEffect(() => {
    if (!focusTarget) return;
    const target = locations.find((l) => l.id === focusTarget.id);
    if (!target) return;
    const w = 210;
    const h = w * (DEFAULT_VB.h / DEFAULT_VB.w);
    setVb(clampViewBox(target.x - w / 2, target.y - h / 2, w, h));
  }, [focusTarget, locations]);

  useEffect(() => {
    if (resetViewNonce === undefined || resetViewNonce === 0) return;
    setVb(DEFAULT_VB);
  }, [resetViewNonce]);

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!interactiveControls) return;
    // Ignore right clicks
    if (e.button !== 0) return;
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      origX: vb.x,
      origY: vb.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current.active || !svgRefInternal.current) return;
    const dxPx = e.clientX - dragRef.current.startX;
    const dyPx = e.clientY - dragRef.current.startY;
    if (Math.hypot(dxPx, dyPx) > 4) {
      dragRef.current.moved = true;
    }
    if (!dragRef.current.moved) return;
    const rect = svgRefInternal.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dxSvg = (dxPx / rect.width) * vb.w;
    const dySvg = (dyPx / rect.height) * vb.h;
    setVb((prev) => clampViewBox(dragRef.current.origX - dxSvg, dragRef.current.origY - dySvg, prev.w, prev.h));
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const svgRefInternal = useRef<SVGSVGElement | null>(null);
  const assignSvgRef = (node: SVGSVGElement | null) => {
    svgRefInternal.current = node;
    if (svgRef) {
      (svgRef as React.MutableRefObject<SVGSVGElement | null>).current = node;
    }
  };

  // Scale cartographic glyphs cleanly as user zooms in so clustered points separate without bloating
  const markerScale = Math.max(0.55, Math.min(1.25, 1.05 / Math.pow(zoomFactor, 0.55)));

  const regionShapes = useMemo(() => {
    if (!showRegions) return [];
    const out: { loc: MapLocationItem; paths: string[]; color: string; active: boolean }[] = [];
    for (const loc of locations) {
      if (!loc.regionPolygons || loc.regionPolygons.length === 0) continue;
      const isFocused =
        selectedId === loc.id ||
        highlightedId === loc.id ||
        correctId === loc.id ||
        revealedIds.includes(loc.id);
      out.push({
        loc,
        paths: loc.regionPolygons.map((poly) => coordsToSvgPath(poly, true)),
        color: loc.regionColor || '#16a34a',
        active: isFocused,
      });
    }
    return out;
  }, [locations, showRegions, selectedId, highlightedId, correctId, revealedIds]);

  const orderedLocations = useMemo(() => {
    if (!priorityId) return locations;
    const target = locations.find((l) => l.id === priorityId);
    if (!target) return locations;
    return [...locations.filter((l) => l.id !== priorityId), target];
  }, [locations, priorityId]);

  const activeViewBox = a4Frame
    ? SOI_A4_VIEWBOX
    : `${vb.x.toFixed(1)} ${vb.y.toFixed(1)} ${vb.w.toFixed(1)} ${vb.h.toFixed(1)}`;

  const tropicPath = useMemo(
    () =>
      coordsToSvgPath(
        [
          [23.5, 68.0],
          [23.5, 74.0],
          [23.5, 80.0],
          [23.5, 86.0],
          [23.5, 92.5],
        ],
        false
      ),
    []
  );

  return (
    <div
      ref={containerRef}
      className="relative w-full overflow-hidden rounded-2xl border border-stone-200 dark:border-stone-800 bg-[#EDF3F7] dark:bg-[#161B20]"
    >
      {/* Interactive Zoom / Pan Controls */}
      {interactiveControls && !a4Frame && (
        <div className="no-print absolute top-3 right-3 z-10 flex flex-col gap-1.5 rounded-xl border border-stone-200/90 dark:border-stone-700/90 bg-white/92 dark:bg-[#1c1a17]/92 p-1.5 backdrop-blur-xs shadow-sm">
          <button
            type="button"
            onClick={() => handleZoom(1.38)}
            title="Zoom in"
            aria-label="Zoom in"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => handleZoom(1 / 1.38)}
            title="Zoom out"
            aria-label="Zoom out"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
          >
            <Minus className="h-4 w-4" />
          </button>
          {(selectedId || highlightedId || correctId) && (
            <button
              type="button"
              onClick={focusSelected}
              title="Zoom to active location"
              aria-label="Zoom to active location"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-sky-700 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/40 transition-colors"
            >
              <Focus className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={resetView}
            title="Reset view to full India map"
            aria-label="Reset zoom and pan"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          {onToggleFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen map'}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen map'}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
            >
              {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Expand className="h-3.5 w-3.5" />}
            </button>
          )}
        </div>
      )}

      {/* Zoom Level + Pan Indicator */}
      {interactiveControls && !a4Frame && (
        <div className="no-print absolute top-3 left-3 z-10 inline-flex items-center gap-1.5 rounded-lg border border-stone-200/90 dark:border-stone-700/90 bg-white/90 dark:bg-[#1c1a17]/90 px-2.5 py-1 text-[11px] font-mono text-stone-600 dark:text-stone-300 backdrop-blur-xs">
          <Move className="h-3 w-3 text-stone-500" />
          <span>{zoomFactor.toFixed(1)}× · Drag to pan</span>
        </div>
      )}

      <svg
        ref={assignSvgRef}
        xmlns="http://www.w3.org/2000/svg"
        viewBox={activeViewBox}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className={`w-full h-auto ${isFullscreen ? 'max-h-[calc(100vh-145px)]' : 'max-h-[700px]'} select-none touch-none ${
          interactiveControls && !a4Frame ? 'cursor-grab active:cursor-grabbing' : ''
        }`}
        role="img"
        aria-label="Official Survey of India Outline Map for CBSE Class 10 Board Exam Practice"
      >
        <defs>
          <clipPath id="soi-india-mainland-clip">
            <path d={SOI_MAINLAND_PATH} />
          </clipPath>
        </defs>

        {/* Background fill (ensures downloadable SVG & print sheets have clean sea backdrop) */}
        <rect x="0" y="0" width="595.5" height="842.26" className="fill-[#EDF3F7] dark:fill-[#161B20]" />

        {/* A4 Neatline Frame & Header when in full Survey of India A4 Sheet mode */}
        {a4Frame && (
          <g>
            <rect
              x={SOI_NEATLINE.x}
              y={SOI_NEATLINE.y}
              width={SOI_NEATLINE.width}
              height={SOI_NEATLINE.height}
              fill="none"
              className="stroke-stone-800 dark:stroke-stone-300"
              strokeWidth="1.1"
            />
            <text
              x="297.75"
              y="58"
              textAnchor="middle"
              className="fill-stone-900 dark:fill-stone-100 font-display text-[15px] font-bold"
            >
              {sheetTitle || 'INDIA — POLITICAL OUTLINE MAP (CBSE CLASS X)'}
            </text>
            <text
              x="297.75"
              y="74"
              textAnchor="middle"
              className="fill-stone-600 dark:fill-stone-400 font-mono text-[8.5px]"
            >
              Scale 1:16,000,000 · Official Survey of India Boundary · Session 2026–27
            </text>
          </g>
        )}

        {/* Official Survey of India Graticule */}
        {showGraticule && (
          <g className="stroke-sky-900/15 dark:stroke-sky-200/12" strokeWidth="0.45" fill="none">
            {SOI_GRATICULE_PATHS.map((d, idx) => (
              <path key={`grat-${idx}`} d={d} />
            ))}
            <path
              d={tropicPath}
              className="stroke-amber-700/40 dark:stroke-amber-400/35"
              strokeWidth="0.65"
              strokeDasharray="4 3"
            />
            <text
              x="54"
              y="402"
              className="fill-amber-800/65 dark:fill-amber-300/65 font-mono text-[6.5px]"
            >
              23°30′N Tropic of Cancer
            </text>
          </g>
        )}

        {/* Graticule Degree Labels */}
        {showGraticule && (
          <g className="fill-sky-900/45 dark:fill-sky-200/40 font-mono text-[7px]">
            <text x="80" y="714">70°E</text>
            <text x="247" y="714">80°E</text>
            <text x="415" y="714">90°E</text>
            <text x="37" y="655">10°N</text>
            <text x="37" y="458">20°N</text>
            <text x="37" y="264">30°N</text>
          </g>
        )}

        {/* Ocean / Sea Labels */}
        <g className="fill-sky-900/40 dark:fill-sky-200/35 font-mono text-[9.5px] tracking-[0.22em] uppercase">
          <text x="58" y="562">Arabian Sea</text>
          <text x="348" y="540">Bay of Bengal</text>
          <text x="210" y="716">Indian Ocean</text>
        </g>

        {/* Official Survey of India Mainland Base Fill */}
        <path
          d={SOI_MAINLAND_PATH}
          className="fill-[#FAF8F4] dark:fill-[#26231D]"
          stroke="none"
        />

        {/* NCERT Soil / Crop Regions Clipped Cleanly to India's Official Border */}
        {regionShapes.length > 0 && (
          <g clipPath="url(#soi-india-mainland-clip)">
            {regionShapes.map((reg) => {
              const anyFocused = regionShapes.some((r) => r.active);
              const opacity = anyFocused ? (reg.active ? 0.38 : 0.1) : 0.24;
              return (
                <g
                  key={`reg-${reg.loc.id}`}
                  onClick={(e) => {
                    if (dragRef.current.moved) return;
                    if (!onSelectLocation) return;
                    e.stopPropagation();
                    onSelectLocation(reg.loc);
                  }}
                  className={onSelectLocation ? 'cursor-pointer' : ''}
                >
                  {reg.paths.map((p, idx) => (
                    <path
                      key={idx}
                      d={p}
                      fill={reg.color}
                      fillOpacity={opacity}
                      stroke={reg.color}
                      strokeOpacity={reg.active ? 0.85 : 0.35}
                      strokeWidth={reg.active ? 1.1 : 0.5}
                      strokeDasharray={reg.active ? undefined : '2.5 2'}
                    />
                  ))}
                </g>
              );
            })}
          </g>
        )}

        {/* Official Survey of India Major Rivers (Clipped inside India) */}
        {showRivers && (
          <g
            clipPath="url(#soi-india-mainland-clip)"
            className="stroke-sky-600/75 dark:stroke-sky-400/70"
            fill="none"
            strokeWidth="0.68"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {SOI_RIVER_PATHS.map((d, idx) => (
              <path key={`riv-${idx}`} d={d} />
            ))}
          </g>
        )}

        {/* Official Survey of India 28 States & 8 Union Territories Boundaries */}
        {showStateBoundaries && (
          <g
            className="stroke-stone-500/70 dark:stroke-stone-400/55"
            fill="none"
            strokeWidth="0.52"
            strokeLinejoin="round"
          >
            {SOI_STATE_BOUNDARY_PATHS.map((d, idx) => (
              <path key={`st-${idx}`} d={d} />
            ))}
          </g>
        )}

        {/* Official Survey of India Outer National Boundary & Coastline */}
        <path
          d={SOI_MAINLAND_PATH}
          fill="none"
          className="stroke-stone-800 dark:stroke-stone-300"
          strokeWidth="1.05"
          strokeLinejoin="round"
        />

        {/* Official Survey of India Islands (Andaman & Nicobar, Lakshadweep, Coastal) */}
        <g
          className="fill-[#FAF8F4] dark:fill-[#26231D] stroke-stone-800 dark:stroke-stone-300"
          strokeWidth="0.55"
          strokeLinejoin="round"
        >
          {SOI_ISLAND_PATHS.map((d, idx) => (
            <path key={`isl-${idx}`} d={d} />
          ))}
        </g>

        {/* Prescribed CBSE Markers */}
        {showMarkers &&
          orderedLocations.map((loc) => {
            const isSelected = selectedId === loc.id;
            const isHighlighted = highlightedId === loc.id;
            const isCorrect = correctId === loc.id;
            const isWrong = wrongId === loc.id;
            const isRevealed = revealedIds.includes(loc.id);
            const blankTag = blankMarkerTags?.[loc.id];

            let fill = getFeatureColor(loc.featureType, loc.subject);
            if (isCorrect) fill = '#16a34a';
            else if (isWrong) fill = '#dc2626';
            else if (isHighlighted || isSelected) fill = '#0284c7';

            const activeScale =
              isHighlighted || isSelected || isCorrect || isWrong || isRevealed
                ? markerScale * 1.25
                : markerScale;

            const shouldShowName =
              showLabels || (isSelected && showSelectedLabel) || isCorrect || isRevealed;

            const displayText = blankTag && !shouldShowName
              ? blankTag
              : blankTag && shouldShowName
                ? `${blankTag}. ${loc.name.split(' (')[0]}`
                : loc.name.split(' (')[0];

            const showTagChip = Boolean(blankTag) || shouldShowName;

            return (
              <g
                key={loc.id}
                transform={`translate(${loc.x}, ${loc.y})`}
                onClick={(e) => {
                  if (dragRef.current.moved) return;
                  e.stopPropagation();
                  onSelectLocation?.(loc);
                }}
                className={onSelectLocation ? 'cursor-pointer' : ''}
              >
                {/* Larger invisible hit area for accurate touch/mouse selection */}
                <circle r={9 * markerScale} fill="transparent" />

                {(isHighlighted || isSelected || isCorrect) && (
                  <circle
                    r={9.5 * markerScale}
                    fill={isCorrect ? '#16a34a' : '#0284c7'}
                    fillOpacity="0.18"
                    stroke={isCorrect ? '#16a34a' : '#0284c7'}
                    strokeWidth={1.05 * markerScale}
                  />
                )}

                <CartographicGlyph type={loc.featureType} fill={fill} scale={activeScale} />

                {showTagChip && (
                  <g transform={`translate(${6.5 * markerScale}, ${2.2 * markerScale}) scale(${markerScale})`}>
                    <rect
                      x="-2.2"
                      y="-7.8"
                      width={
                        blankTag && !shouldShowName
                          ? Math.max(12, displayText.length * 6.2 + 5)
                          : Math.min(130, displayText.length * 4.5 + 8)
                      }
                      height="11.2"
                      rx="2.4"
                      className="fill-white/94 dark:fill-[#141210]/94 stroke-stone-300 dark:stroke-stone-700"
                      strokeWidth="0.65"
                    />
                    <text className="fill-stone-900 dark:fill-stone-100 text-[7.5px] font-semibold">
                      {displayText}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

        {/* Official Survey of India Attribution inside SVG (preserved in Prints & Downloads) */}
        <text
          x={a4Frame ? 42 : vb.x + 8}
          y={a4Frame ? 802 : vb.y + vb.h - 6}
          className="fill-stone-600/85 dark:fill-stone-400/85 font-mono text-[6.5px]"
        >
          {SOI_ATTRIBUTION}
        </text>
      </svg>
    </div>
  );
};
