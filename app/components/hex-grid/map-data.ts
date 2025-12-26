import { axialDistance, axialRange } from "./hex-grid";
import type { Axial } from "./hex-grid";

export type RingId = 0 | 1 | 2 | 3 | 4;

export type HexTile = {
  id: string;
  axial: Axial;
  ring: RingId;
};

export const MAX_RING: RingId = 4;

export function generateHexTiles(maxRing: RingId = MAX_RING): HexTile[] {
  const tiles: HexTile[] = [];
  const coords = axialRange(maxRing);
  for (const axial of coords) {
    const distance = axialDistance({ q: 0, r: 0 }, axial);
    if (distance <= maxRing) {
      tiles.push({
        id: `${axial.q},${axial.r}`,
        axial,
        ring: distance as RingId,
      });
    }
  }
  return tiles;
}
