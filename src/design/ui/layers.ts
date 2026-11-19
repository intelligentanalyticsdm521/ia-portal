/**
 * design/ui/layers.ts: the Design Studio's stacking layers. PURE.
 *
 * The studio (DesignBuilder) is a fixed layer over the Portal. A box its host
 * opens over it (Document Studio's Property Maps, product and clause pickers,
 * Ask IDA) must be drawn above it, or it opens hidden under the studio and the
 * click or drop that opened it looks refused (D-PROPERTY-MAPS-TILE-WONT-DROP,
 * 17 Nov 2026: Brandon could not drop Property Maps in Rolling In It's
 * proposal; the box was at 70, under the studio's 1200).
 * test/document-studio-overlays.test.mjs pins it.
 */

/** The studio itself. */
export const DESIGN_BUILDER_Z = 1200;

/** A box the studio's host opens over the studio. */
export const OVER_DESIGN_BUILDER_Z = 1300;
