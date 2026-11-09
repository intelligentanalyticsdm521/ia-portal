/**
 * lib/propertyMeasure/tileCounter.ts: what one Property Maps session loads from
 * the map servers (Brandon, 3 Nov 2026: "We also need to make sure we're
 * tracking costs if any for this tool"). PURE: no React, no fetch.
 *
 * Esri's satellite pictures are free up to 2,000,000 tiles a month across every
 * business on the platform, then billed. The map (MeasureMap) and the proposal
 * picture (composeExhibit) tell the counter about each tile that loaded; each
 * tile is counted once a session. When the session ends the Portal sends ONE
 * small report, never one per tile: POST /property-measure/usage/tiles
 * { esri, mapbox, osm } (oliver-api lib/propertyMeasure/tileMeter.js). The
 * OpenStreetMap street map is free and is counted only as a number.
 */
import type { TileSource } from "./mercator";

export type TileProvider = "esri" | "mapbox" | "osm";

/** The server a tile really comes from: a satellite source without its key falls back to the street map (mercator.tileUrl). PURE. */
export function tileProviderOf(src: Pick<TileSource, "provider" | "token">): TileProvider {
  if (src.provider === "esri" && src.token) return "esri";
  if (src.provider === "mapbox" && src.token) return "mapbox";
  return "osm";
}

export interface TileReport { esri: number; mapbox: number; osm: number }

export interface TileCounter {
  /** A tile finished loading: `key` is "z/x/y". Counted once a session. */
  loaded(provider: TileProvider, key: string): void;
  /** What has been counted and not yet reported. */
  peek(): TileReport;
  /** The report to send, or null when there is nothing new; what it returns is not returned again. */
  take(): TileReport | null;
}

export function createTileCounter(): TileCounter {
  const seen = new Set<string>();
  let pending: TileReport = { esri: 0, mapbox: 0, osm: 0 };
  return {
    loaded(provider, key) {
      const id = `${provider}:${key}`;
      if (seen.has(id)) return;
      seen.add(id);
      pending = { ...pending, [provider]: pending[provider] + 1 };
    },
    peek: () => ({ ...pending }),
    take() {
      if (pending.esri + pending.mapbox + pending.osm === 0) return null;
      const out = pending;
      pending = { esri: 0, mapbox: 0, osm: 0 };
      return out;
    },
  };
}

/** Where the report goes. */
export const TILE_REPORT_PATH = "/property-measure/usage/tiles";
