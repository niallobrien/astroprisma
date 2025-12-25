"use client";

import { useMemo, useState } from "react";
import {
  axialToPixel,
  hexPolygonPoints,
  ringRadiusInPixels,
  HEX_RADIUS,
} from "../lib/hex-grid";
import { generateHexTiles } from "../lib/map-data";

const VIEWBOX = { width: 700, height: 500 };
const CENTER = { x: VIEWBOX.width / 2, y: VIEWBOX.height / 2 };
const HEX_PADDING = 6; // small gap between hexes
const HEX_DRAW_RADIUS = HEX_RADIUS - HEX_PADDING;
const RENDER_MAX_RING = 3;

const COLORS = {
  background: "#120826",
  inner: "#f21669",
  ring2: "#ff9b3f",
  middle: "#ffd447",
  outer: "#f7f7ff",
  hoverTint: "#2a1a52",
  starBack: "#6c5fa6",
  starMid: "#b7a8ff",
  starFront: "#ffffff",
  selectionFill: "rgba(242,22,105,0.16)",
};

const RING_STROKES: Record<number, string> = {
  0: COLORS.inner,
  1: COLORS.ring2,
  2: COLORS.middle,
  3: "#f8f6ed",
  4: COLORS.outer,
};

const RING_LABELS = [
  { ring: 1, text: ["INNER", "RING"] },
  { ring: 2, text: ["MIDDLE", "RING"] },
  { ring: 3, text: ["OUTER", "RING"] },
];

const tiles = generateHexTiles(RENDER_MAX_RING);

const CIRCLE_RADII = Array.from({ length: RENDER_MAX_RING + 1 }, (_, ring) => {
  if (ring === 2) {
    // Ring 2 positioned slightly beyond left/right hex centers
    return HEX_RADIUS * 1.5 * 2.15;
  }
  if (ring === 3) {
    // Ring 3 positioned slightly smaller than calculated
    return ringRadiusInPixels(ring) * 0.92;
  }
  return ringRadiusInPixels(ring);
});

function getHexPosition(axial: { q: number; r: number }) {
  const { x, y } = axialToPixel(axial, HEX_RADIUS);
  return { x: CENTER.x + x, y: CENTER.y + y };
}

function ringLabelPosition(radius: number) {
  // Place labels along the top of each circle with slight vertical offset
  return { x: CENTER.x, y: CENTER.y - radius - 24 };
}

export function HexGrid() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  const selectedTile = useMemo(() => {
    if (!selectedId) return null;
    return tiles.find((t) => t.id === selectedId) ?? null;
  }, [selectedId]);

  const selectedCenter = useMemo(() => {
    if (!selectedTile) return null;
    return getHexPosition(selectedTile.axial);
  }, [selectedTile]);

  const handleWheel = (event: React.WheelEvent<SVGSVGElement>) => {
    if (!selectedCenter) return;
    event.preventDefault();

    const svg = event.currentTarget;
    const rect = svg.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const anchorWorldX = selectedCenter.x;
    const anchorWorldY = selectedCenter.y;

    const delta = event.deltaY * -0.002;
    const zoomFactor = 1 + delta;
    const nextZoom = Math.min(5, Math.max(1, zoom * zoomFactor));

    // Ease the selected tile toward the center while zooming (no snapping).
    // Do this by lerping the *tile's current screen position* toward CENTER.
    const currentScreenX = anchorWorldX * zoom + pan.x;
    const currentScreenY = anchorWorldY * zoom + pan.y;

    // Larger wheel deltas move more per step; tiny deltas move less.
    const ease = Math.min(0.18, Math.max(0.02, Math.abs(delta) * 0.4));
    const desiredScreenX = currentScreenX + (CENTER.x - currentScreenX) * ease;
    const desiredScreenY = currentScreenY + (CENTER.y - currentScreenY) * ease;

    // Solve for pan such that after scaling, the tile lands at desiredScreen.
    const nextPanX = desiredScreenX - anchorWorldX * nextZoom;
    const nextPanY = desiredScreenY - anchorWorldY * nextZoom;

    setZoom(nextZoom);
    setPan({ x: nextPanX, y: nextPanY });
  };

  const handleMouseDown = (event: React.MouseEvent<SVGSVGElement>) => {
    if (event.button === 0) {
      const svg = event.currentTarget;
      const rect = svg.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const scaleX = VIEWBOX.width / rect.width;
      const scaleY = VIEWBOX.height / rect.height;
      const viewBoxX = (event.clientX - rect.left) * scaleX;
      const viewBoxY = (event.clientY - rect.top) * scaleY;

      setIsDragging(true);
      setDragStart({ x: viewBoxX - pan.x, y: viewBoxY - pan.y });
    }
  };

  const handleMouseMove = (event: React.MouseEvent<SVGSVGElement>) => {
    if (isDragging) {
      const svg = event.currentTarget;
      const rect = svg.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const scaleX = VIEWBOX.width / rect.width;
      const scaleY = VIEWBOX.height / rect.height;
      const viewBoxX = (event.clientX - rect.left) * scaleX;
      const viewBoxY = (event.clientY - rect.top) * scaleY;

      setPan({
        x: viewBoxX - dragStart.x,
        y: viewBoxY - dragStart.y,
      });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleMouseLeave = () => {
    setIsDragging(false);
  };

  const polygons = useMemo(() => {
    return tiles.map((tile) => {
      const center = getHexPosition(tile.axial);
      const points = hexPolygonPoints(center, HEX_DRAW_RADIUS);
      const stroke = RING_STROKES[tile.ring] ?? COLORS.outer;
      const isSelected = selectedId === tile.id;
      const isHovered = hoveredId === tile.id;
      const fill = "transparent";
      const strokeWidth = isSelected ? 2.5 : 1.5;
      const filter = isSelected ? "url(#hex-glow)" : undefined;
      const ariaLabel =
        tile.ring === 0 ? "Star" : `Hex ${tile.axial.q},${tile.axial.r}`;
      const handleSelect = () =>
        setSelectedId(tile.id === selectedId ? null : tile.id);
      const handleKeyDown = (event: React.KeyboardEvent<SVGPolygonElement>) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          handleSelect();
        }
      };

      return (
        <polygon
          key={tile.id}
          points={points}
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          filter={filter}
          className="transition-transform duration-200 cursor-pointer focus:outline-none focus-visible:outline-none"
          style={{
            transformOrigin: `${center.x}px ${center.y}px`,
            transform: isHovered ? "scale(1.02)" : undefined,
          }}
          onMouseEnter={() => setHoveredId(tile.id)}
          onMouseLeave={() =>
            setHoveredId((prev) => (prev === tile.id ? null : prev))
          }
          onClick={handleSelect}
          role="button"
          tabIndex={0}
          aria-label={ariaLabel}
          onKeyDown={handleKeyDown}
        />
      );
    });
  }, [hoveredId, selectedId]);

  return (
    <div className="relative h-screen w-full text-white overflow-hidden select-none">
      <div className="relative h-full w-full flex items-center justify-center">
        <svg
          viewBox={`0 0 ${VIEWBOX.width} ${VIEWBOX.height}`}
          className="max-h-full max-w-full transition-transform duration-100 ease-out overflow-visible"
          style={{
            cursor: isDragging ? "grabbing" : "grab",
            overflow: "visible",
          }}
          suppressHydrationWarning
          role="img"
          aria-label="Hex grid star map"
          onWheel={handleWheel}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseLeave}
        >
          <defs>
            <filter id="hex-glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur in="SourceAlpha" stdDeviation="6" result="blur" />
              <feFlood
                floodColor={COLORS.inner}
                floodOpacity="0.65"
                result="color"
              />
              <feComposite in="color" in2="blur" operator="in" result="glow" />
              <feMerge>
                <feMergeNode in="glow" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <g transform={`translate(${pan.x} ${pan.y}) scale(${zoom})`}>
            {CIRCLE_RADII.slice(1).map((radius, idx) => (
              <g key={radius}>
                <circle
                  cx={CENTER.x}
                  cy={CENTER.y}
                  r={radius}
                  fill="none"
                  stroke={RING_STROKES[idx + 1]}
                  strokeWidth={2}
                  strokeOpacity={0.5}
                />
                {(() => {
                  const label = RING_LABELS.find(
                    (entry) => entry.ring === idx + 1
                  );
                  if (!label) return null;
                  const pos = ringLabelPosition(radius);
                  const labelColor = RING_STROKES[label.ring] ?? COLORS.outer;
                  return (
                    <text
                      x={pos.x}
                      y={pos.y}
                      textAnchor="middle"
                      fontSize={13}
                      fontWeight={600}
                      letterSpacing="0.06em"
                      fill={labelColor}
                      fillOpacity={0.5}
                      paintOrder="stroke"
                      stroke="#120826"
                      strokeWidth={0.1}
                      strokeOpacity={0.5}
                    >
                      {label.text.map((word, i) => (
                        <tspan key={i} x={pos.x} dy={i === 0 ? 0 : "1.2em"}>
                          {word}
                        </tspan>
                      ))}
                    </text>
                  );
                })()}
              </g>
            ))}

            <g>{polygons}</g>

            <g>
              <circle
                cx={CENTER.x}
                cy={CENTER.y}
                r={HEX_DRAW_RADIUS * 0.6}
                fill={COLORS.inner}
              />
              <text
                x={CENTER.x}
                y={CENTER.y + 4}
                textAnchor="middle"
                fontSize={14}
                fontWeight={700}
                letterSpacing="0.08em"
                fill="#2b262f"
                paintOrder="stroke"
                stroke="#120826"
                strokeWidth={0.35}
              >
                STAR
              </text>
            </g>
          </g>
        </svg>
      </div>
    </div>
  );
}
