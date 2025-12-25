export type Axial = { q: number; r: number };
export type Cube = { x: number; y: number; z: number };

export const HEX_RADIUS = 54;
export const SQRT3 = Math.sqrt(3);

export function axialToCube({ q, r }: Axial): Cube {
  return { x: q, y: -q - r, z: r };
}

export function cubeToAxial({ x, z }: Cube): Axial {
  return { q: x, r: z };
}

export function axialToPixel(axial: Axial, size = HEX_RADIUS) {
  // Flat-top orientation
  const x = size * (1.5 * axial.q);
  const y = size * (SQRT3 * (axial.r + axial.q / 2));
  return { x, y };
}

export function hexCorner(
  center: { x: number; y: number },
  size = HEX_RADIUS,
  i: number
) {
  const angleDeg = 60 * i;
  const angleRad = (Math.PI / 180) * angleDeg;
  return {
    x: center.x + size * Math.cos(angleRad),
    y: center.y + size * Math.sin(angleRad),
  };
}

export function hexPolygonPoints(
  center: { x: number; y: number },
  size = HEX_RADIUS
) {
  const points = [] as Array<string>;
  for (let i = 0; i < 6; i++) {
    const { x, y } = hexCorner(center, size, i);
    points.push(`${x},${y}`);
  }
  return points.join(" ");
}

export const axialDirections: Axial[] = [
  { q: 1, r: 0 },
  { q: 1, r: -1 },
  { q: 0, r: -1 },
  { q: -1, r: 0 },
  { q: -1, r: 1 },
  { q: 0, r: 1 },
];

export function axialNeighbor(axial: Axial, direction: number): Axial {
  const dir = axialDirections[direction % 6];
  return { q: axial.q + dir.q, r: axial.r + dir.r };
}

export function cubeDistance(a: Cube, b: Cube) {
  return (Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.z - b.z)) / 2;
}

export function axialDistance(a: Axial, b: Axial) {
  return cubeDistance(axialToCube(a), axialToCube(b));
}

export function axialRing(radius: number): Axial[] {
  if (radius === 0) return [{ q: 0, r: 0 }];
  const results: Axial[] = [];
  let hex: Axial = {
    q: 0 + axialDirections[4].q * radius,
    r: 0 + axialDirections[4].r * radius,
  };
  for (let side = 0; side < 6; side++) {
    for (let step = 0; step < radius; step++) {
      results.push(hex);
      hex = axialNeighbor(hex, side);
    }
  }
  return results;
}

export function axialRange(radius: number): Axial[] {
  const results: Axial[] = [];
  for (let q = -radius; q <= radius; q++) {
    const r1 = Math.max(-radius, -q - radius);
    const r2 = Math.min(radius, -q + radius);
    for (let r = r1; r <= r2; r++) {
      results.push({ q, r });
    }
  }
  return results;
}

export function ringRadiusInPixels(radius: number, size = HEX_RADIUS) {
  // Distance from origin to a hex center at axial (radius, 0)
  const dx = size * 1.5 * radius;
  const dy = size * (SQRT3 * (radius / 2));
  return Math.hypot(dx, dy);
}
