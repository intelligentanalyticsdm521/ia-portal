/**
 * design/shapes.ts — THE shape set of the one Design Studio (port from the
 * older Creative Studio, 11 Nov 2026; Brandon failed Canvas and Media Studio
 * for "a super cheap almost useless knockoff").
 *
 * The paths are the older Creative Studio's own (builder/adapters/mybrand/
 * scene.ts ICON_PATHS, the shape-like ones: octagon, speech bubble, half and
 * quarter circle, the slanted and tapered boxes, waves, polygons, arrows,
 * badges, shields, hearts, blobs), plus a banner and a chevron. Each is drawn
 * in a 100 x 100 box and stretched to the frame it sits in.
 *
 * ONE list, read by the Shape widget's choices, the picture's Crop to a shape
 * and the Frame widget, on the canvas (design/canvas.ts) and on a web page
 * (design/widgets/design.ts). Pure: no React.
 */

export interface ShapeKind {
  value: string;
  label: string;
  /** 100 x 100 path. Absent: one of the five drawn by their own element (rect, ellipse, triangle, star, line). */
  d?: string;
}

/** The five the Shape widget always had; their drawing is unchanged so older designs keep their bytes. */
export const BASIC_SHAPES: ShapeKind[] = [
  { value: "rect", label: "Rectangle" },
  { value: "ellipse", label: "Circle / oval" },
  { value: "triangle", label: "Triangle" },
  { value: "star", label: "Star" },
  { value: "line", label: "Line" },
];

/** The full set, ported. In the order the Shape list shows them. */
export const PATH_SHAPES: ShapeKind[] = [
  // Polygons
  { value: "diamond", label: "Diamond", d: "M50 2 L98 50 L50 98 L2 50 Z" },
  { value: "pentagon", label: "Pentagon", d: "M50 4 L97 38 L79 94 H21 L3 38 Z" },
  { value: "hexagon", label: "Hexagon", d: "M25 7 H75 L98 50 L75 93 H25 L2 50 Z" },
  { value: "octagon", label: "Octagon", d: "M30 2 H70 L98 30 V70 L70 98 H30 L2 70 V30 Z" },
  { value: "right-triangle", label: "Right triangle", d: "M0 0 L100 100 H0 Z" },
  // Slanted and tapered boxes
  { value: "parallelogram", label: "Slanted box", d: "M24 6 H98 L76 94 H2 Z" },
  { value: "trapezoid", label: "Tapered box", d: "M20 6 H80 L98 94 H2 Z" },
  { value: "slant", label: "Box with a slanted edge", d: "M0 0 H100 V72 L0 100 Z" },
  // Circles in part
  { value: "halfcircle", label: "Half circle", d: "M0 100 A50 50 0 0 1 100 100 Z" },
  { value: "quartercircle", label: "Quarter circle", d: "M0 0 H100 A100 100 0 0 1 0 100 Z" },
  { value: "arch", label: "Arch", d: "M10 100 V50 Q10 5 50 5 Q90 5 90 50 V100 Z" },
  { value: "ring", label: "Ring", d: "M50 5 A45 45 0 1 0 50 95 A45 45 0 1 0 50 5 Z M50 30 A20 20 0 1 1 50 70 A20 20 0 1 1 50 30 Z" },
  // Speech, arrows, banners
  { value: "bubble", label: "Speech bubble", d: "M10 10 H90 Q95 10 95 15 V60 Q95 65 90 65 H45 L25 85 V65 H10 Q5 65 5 60 V15 Q5 10 10 10 Z" },
  { value: "arrow", label: "Arrow right", d: "M5 42 H60 V22 L95 50 L60 78 V58 H5 Z" },
  { value: "arrowleft", label: "Arrow left", d: "M95 42 H40 V22 L5 50 L40 78 V58 H95 Z" },
  { value: "arrowup", label: "Arrow up", d: "M42 95 V40 H22 L50 5 L78 40 H58 V95 Z" },
  { value: "arrowdown", label: "Arrow down", d: "M42 5 V60 H22 L50 95 L78 60 H58 V5 Z" },
  { value: "chevron", label: "Chevron", d: "M0 0 H70 L100 50 L70 100 H0 L30 50 Z" },
  { value: "banner", label: "Banner", d: "M0 25 H100 L88 50 L100 75 H0 L12 50 Z" },
  { value: "flag", label: "Flag", d: "M20 5 H28 V95 H20 Z M28 10 H85 L70 30 L85 50 H28 Z" },
  { value: "tag", label: "Tag", d: "M5 5 H55 L95 45 L55 85 L5 45 Z M25 20 A8 8 0 1 1 25 36 A8 8 0 1 1 25 20 Z" },
  // Badges, shields, hearts, stars
  { value: "seal", label: "Badge (seal)", d: "M50 2 L62 12 L78 8 L82 24 L98 30 L90 45 L98 60 L82 66 L78 82 L62 78 L50 88 L38 78 L22 82 L18 66 L2 60 L10 45 L2 30 L18 24 L22 8 L38 12 Z" },
  { value: "burst", label: "Burst", d: "M50 0 L60 40 L100 50 L60 60 L50 100 L40 60 L0 50 L40 40 Z" },
  { value: "sparkle", label: "Sparkle", d: "M50 5 L58 42 L95 50 L58 58 L50 95 L42 58 L5 50 L42 42 Z" },
  { value: "shield", label: "Shield", d: "M50 3 L90 18 V50 Q90 82 50 97 Q10 82 10 50 V18 Z" },
  { value: "heart", label: "Heart", d: "M50 88 C20 62 5 44 5 28 C5 12 18 4 30 4 C39 4 46 9 50 16 C54 9 61 4 70 4 C82 4 95 12 95 28 C95 44 80 62 50 88 Z" },
  { value: "plus", label: "Plus", d: "M38 5 H62 V38 H95 V62 H62 V95 H38 V62 H5 V38 H38 Z" },
  { value: "xmark", label: "Cross", d: "M20 8 L50 38 L80 8 L92 20 L62 50 L92 80 L80 92 L50 62 L20 92 L8 80 L38 50 L8 20 Z" },
  // Waves and blobs
  { value: "wave", label: "Wave", d: "M0 60 Q12 40 25 55 Q38 70 50 55 Q62 40 75 55 Q88 70 100 55 V100 H0 Z" },
  { value: "wave2", label: "Wide wave", d: "M0 45 Q25 15 50 45 Q75 75 100 45 V100 H0 Z" },
  { value: "scallop", label: "Scalloped edge", d: "M0 100 V20 Q12 6 25 20 Q38 34 50 20 Q62 6 75 20 Q88 34 100 20 V100 Z" },
  { value: "blob1", label: "Blob 1", d: "M83 18 Q97 34 93 55 Q89 76 70 88 Q49 99 30 89 Q10 79 6 57 Q3 36 18 20 Q34 4 57 5 Q72 6 83 18 Z" },
  { value: "blob2", label: "Blob 2", d: "M76 10 Q95 22 96 45 Q97 70 78 84 Q58 97 36 92 Q13 86 6 64 Q0 42 14 24 Q28 6 52 4 Q66 3 76 10 Z" },
  { value: "blob3", label: "Blob 3", d: "M70 6 Q92 12 95 34 Q98 55 86 72 Q73 90 50 94 Q26 97 12 80 Q-1 62 5 40 Q11 18 32 9 Q50 2 70 6 Z" },
];

export const SHAPE_KINDS: ShapeKind[] = [...BASIC_SHAPES, ...PATH_SHAPES];

const BY_VALUE: Record<string, ShapeKind> = Object.fromEntries(SHAPE_KINDS.map((s) => [s.value, s]));

/** The 100 x 100 path of a kind, or null for the five drawn by their own element. */
export function shapeD(kind: string): string | null {
  return BY_VALUE[kind]?.d ?? null;
}

/** The 100 x 100 outline of ANY closed kind (the five basic ones too), for a crop or a frame. Null for a line or an unknown kind. */
export function outlineD(kind: string): string | null {
  if (kind === "rect") return "M0 0 H100 V100 H0 Z";
  if (kind === "ellipse" || kind === "circle") return "M50 0 A50 50 0 1 1 50 100 A50 50 0 1 1 50 0 Z";
  if (kind === "triangle") return "M50 0 L100 100 H0 Z";
  if (kind === "star") {
    const pts: string[] = [];
    for (let i = 0; i < 10; i++) {
      const a = (Math.PI / 5) * i - Math.PI / 2;
      const rr = i % 2 === 0 ? 50 : 22.5;
      pts.push(`${Math.round((50 + rr * Math.cos(a)) * 100) / 100} ${Math.round((50 + rr * Math.sin(a)) * 100) / 100}`);
    }
    return `M${pts.join("L")}Z`;
  }
  return shapeD(kind);
}

/** The choices for a select of shapes. `closed` leaves out the Line (a crop or a frame needs an inside). */
export function shapeChoices(closed = false): { value: string; label: string }[] {
  return SHAPE_KINDS.filter((s) => !closed || s.value !== "line").map((s) => ({ value: s.value, label: s.label }));
}

/** Crop to a shape: none, a circle, rounded corners, or any closed shape of the set. */
export const CROP_SHAPE_CHOICES: { value: string; label: string }[] = [
  { value: "", label: "No shape (as the box is)" },
  { value: "circle", label: "Circle" },
  { value: "rounded", label: "Rounded corners" },
  ...shapeChoices(true).filter((c) => c.value !== "rect" && c.value !== "ellipse"),
];

/** The 100 x 100 outline a crop shape cuts to (rounded corners at 12%). Null = no crop. */
export function cropD(shape: string): string | null {
  if (!shape) return null;
  if (shape === "rounded") return "M12 0 H88 Q100 0 100 12 V88 Q100 100 88 100 H12 Q0 100 0 88 V12 Q0 0 12 0 Z";
  return outlineD(shape);
}
