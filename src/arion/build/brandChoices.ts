/**
 * arion/build/brandChoices.ts — the pure half of the website builder's Brand step (Brandon approved the mockup
 * reviews/MOCKUP_BRAND_STEP_2026-12-08.html on 8 Dec 2026, decisions page B2: "Approved with your picks", every
 * recommended answer):
 *
 *   1  all 29 fonts in 6 groups (17 already in Design Studio, 12 new), each drawn in its own font, plus the
 *      fonts the step listed before (Gate D: Roboto, Raleway, Karla, Source Sans Pro, Georgia, Inconsolata) under More
 *   2  "We are brand new: decide for me" shows 3 brands at a time
 *   3  Shuffle as often as they like (IDA's picks are curated sets: no AI call, nothing to pay)
 *   6  brand voice: Friendly / Expert / Bold
 *   7  icon style optional, Line by default
 *   8  Skip for now uses IDA's first pick, marked "Not picked yet"
 *   9  the lazy fox line, plus a box to type their own words
 *   10 display fonts are for headings only (greyed out when picking the text font)
 *
 * IDA's picks are made HERE from curated brand sets (palette + font pair + voice + icon style + word logo
 * capitals), chosen by the kind of business and the words of the interview. Nothing is invented about the
 * business: a set's name and its one line describe the look, never the business. No React, no DOM.
 */

export const PANGRAM = 'The quick brown fox jumps over the lazy dog';

export type FontGroup = 'clean' | 'friendly' | 'bold' | 'classic' | 'playful' | 'hand' | 'more';
export type BrandStart = 'have' | 'decide' | 'skip';
export type BrandVoice = 'friendly' | 'expert' | 'bold';
export type IconStyle = 'none' | 'line' | 'filled' | 'hand';

export interface BrandFont {
  name: string;
  group: FontGroup;
  /** Already in Design Studio's list before 8 Dec 2026 (the others are tagged New). */
  inStudio: boolean;
  /** A display font: hard to read in long paragraphs, so headings only (pick 10). */
  headingsOnly?: boolean;
  /** The weights Google Fonts has for it (a request for a weight it lacks fails). */
  weights: number[];
  /** A font every computer has: nothing to load. */
  system?: boolean;
}

const f = (name: string, group: FontGroup, inStudio: boolean, weights: number[], headingsOnly = false, system = false): BrandFont =>
  ({ name, group, inStudio, weights, ...(headingsOnly ? { headingsOnly: true } : {}), ...(system ? { system: true } : {}) });

/** The mockup's 29, in its groups and order, then More (the fonts this step listed before). */
export const BRAND_FONTS: readonly BrandFont[] = Object.freeze([
  f('Inter', 'clean', true, [400, 700]), f('DM Sans', 'clean', true, [400, 700]), f('Manrope', 'clean', true, [400, 700]), f('Work Sans', 'clean', true, [400, 700]), f('Open Sans', 'clean', true, [400, 700]),
  f('Nunito', 'friendly', true, [400, 700]), f('Poppins', 'friendly', true, [400, 700]), f('Rubik', 'friendly', true, [400, 700]), f('Quicksand', 'friendly', false, [400, 700]), f('Lato', 'friendly', true, [400, 700]),
  f('Montserrat', 'bold', true, [400, 700]), f('Oswald', 'bold', true, [400, 700]), f('Bebas Neue', 'bold', true, [400], true), f('Archivo Black', 'bold', false, [400], true), f('Anton', 'bold', false, [400], true),
  f('Playfair Display', 'classic', true, [400, 700]), f('Merriweather', 'classic', true, [400, 700]), f('Lora', 'classic', true, [400, 700]), f('Libre Baskerville', 'classic', true, [400, 700]), f('PT Serif', 'classic', true, [400, 700]),
  f('Fredoka', 'playful', false, [400, 700]), f('Baloo 2', 'playful', false, [400, 700]), f('Bungee', 'playful', false, [400], true), f('Lilita One', 'playful', false, [400], true), f('Chewy', 'playful', false, [400], true),
  f('Caveat', 'hand', false, [400, 700], true), f('Kalam', 'hand', false, [400, 700]), f('Patrick Hand', 'hand', false, [400]), f('Permanent Marker', 'hand', false, [400], true),
  // Gate D: every font the step's two dropdowns offered before stays pickable.
  f('Roboto', 'more', true, [400, 700]), f('Raleway', 'more', true, [400, 700]), f('Karla', 'more', true, [400, 700]),
  f('Source Sans Pro', 'more', false, [400, 700]), f('Georgia', 'more', true, [400, 700], false, true), f('Inconsolata', 'more', false, [400, 700]),
]);

/** The 29 the mockup shows (decision 1). */
export const MOCKUP_FONTS: readonly string[] = BRAND_FONTS.filter((x) => x.group !== 'more').map((x) => x.name);
/** The 12 new ones (not in Design Studio before). */
export const NEW_FONTS: readonly string[] = ['Quicksand', 'Archivo Black', 'Anton', 'Fredoka', 'Baloo 2', 'Bungee', 'Lilita One', 'Chewy', 'Caveat', 'Kalam', 'Patrick Hand', 'Permanent Marker'];

export const FONT_GROUPS: readonly { id: 'pairs' | FontGroup; label: string }[] = [
  { id: 'pairs', label: 'Suggested pairs' }, { id: 'clean', label: 'Clean' }, { id: 'friendly', label: 'Friendly' }, { id: 'bold', label: 'Bold' },
  { id: 'classic', label: 'Classic' }, { id: 'playful', label: 'Playful' }, { id: 'hand', label: 'Handwritten' }, { id: 'more', label: 'More' },
];

/** Heading and text fonts that go together: one tap sets both. */
export const FONT_PAIRS: readonly { name: string; head: string; text: string }[] = [
  { name: 'Clean and sturdy', head: 'Oswald', text: 'Inter' },
  { name: 'Friendly and round', head: 'Fredoka', text: 'Rubik' },
  { name: 'Workshop sign', head: 'Archivo Black', text: 'Work Sans' },
  { name: 'Classic and calm', head: 'Playfair Display', text: 'Lora' },
  { name: 'Modern and bright', head: 'Montserrat', text: 'DM Sans' },
  { name: 'Hand-made notes', head: 'Caveat', text: 'Quicksand' },
];

export function brandFont(name: string | null | undefined): BrandFont | undefined {
  const n = String(name || '').trim().toLowerCase();
  return n ? BRAND_FONTS.find((x) => x.name.toLowerCase() === n) : undefined;
}

/** The fonts the step lists: ours, then any the server sent that we do not list (in More). Pure. */
export function fontsForStep(serverChoices: readonly { value: string }[] | undefined, current: readonly string[] = []): BrandFont[] {
  const out = [...BRAND_FONTS];
  for (const v of [...(serverChoices || []).map((c) => c.value), ...current]) {
    const name = String(v || '').trim();
    if (name && !brandFont(name)) out.push(f(name, 'more', false, [400]));
  }
  return out;
}

/** A CSS font stack for a family name: a fallback of its kind so the words read right before the font arrives. Pure. */
export function fontStack(name: string): string {
  const fo = brandFont(name);
  const fallback = fo?.group === 'classic' || name === 'Georgia' ? 'Georgia, serif' : fo?.group === 'hand' ? 'cursive' : name === 'Inconsolata' ? 'monospace' : 'system-ui, sans-serif';
  return `'${name.replace(/'/g, '')}', ${fallback}`;
}

/** One Google Fonts stylesheet address for one family (one link per family: a family a request cannot serve breaks only itself). Pure. */
export function googleFontHref(name: string): string | null {
  const fo = brandFont(name);
  if (fo?.system) return null;
  const fam = encodeURIComponent(name).replace(/%20/g, '+');
  const weights = fo?.weights?.length ? fo.weights : [400];
  return `https://fonts.googleapis.com/css2?family=${fam}${weights.length > 1 ? `:wght@${weights.join(';')}` : ''}&display=swap`;
}

/* ── Colors ────────────────────────────────────────────────────────────── */

export interface BrandColors { primary: string; secondary: string; accent: string }

const HEX = /^#[0-9a-fA-F]{6}$/;
export const validHex = (h: string | null | undefined): h is string => HEX.test(String(h || ''));

export function luminance(hex: string): number {
  if (!validHex(hex)) return 0;
  const c = hex.slice(1);
  return [0, 2, 4].map((i) => { const x = parseInt(c.substr(i, 2), 16) / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; })
    .reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
}
export function contrast(a: string, b: string): number {
  const A = luminance(a), B = luminance(b);
  return (Math.max(A, B) + 0.05) / (Math.min(A, B) + 0.05);
}
/** White or near-black, whichever reads better on this fill. Pure. */
export function onColor(hex: string): string {
  return contrast(hex, '#FFFFFF') >= contrast(hex, '#1A1A1A') ? '#FFFFFF' : '#1A1A1A';
}

/** The "easy to read" check under the colors: button text on the accent, homepage text on the main color. Pure. */
export function readableWords(c: Partial<BrandColors>): { ok: boolean; text: string } {
  const accent = validHex(c.accent) ? c.accent : validHex(c.primary) ? c.primary : '#000000';
  const main = validHex(c.primary) ? c.primary : '#000000';
  const r = contrast(accent, onColor(accent));
  const hr = contrast(main, onColor(main));
  if (r >= 4.5 && hr >= 4.5) return { ok: true, text: 'Easy to read: button text and homepage text both stand out.' };
  if (r < 4.5) return { ok: false, text: 'Button text is hard to read on this Accent color. Try a darker or brighter accent.' };
  return { ok: false, text: 'Homepage text is hard to read on this Main color. Try a darker main color.' };
}

/* ── IDA's picks: curated brand sets, no AI call ─────────────────────── */

export interface BrandPreset {
  id: string;
  /** The look's name (never a business fact). */
  name: string;
  /** One line about the look. */
  why: string;
  colors: BrandColors;
  head: string;
  text: string;
  voice: BrandVoice;
  icons: IconStyle;
  /** The word logo in capitals. */
  upper?: boolean;
}

const p = (id: string, name: string, why: string, primary: string, secondary: string, accent: string, head: string, text: string, voice: BrandVoice, icons: IconStyle, upper = false): BrandPreset =>
  ({ id, name, why, colors: { primary, secondary, accent }, head, text, voice, icons, ...(upper ? { upper: true } : {}) });

/** The kinds of business IDA has sets for, matched on the business kind key and the owner's own words. */
export const PRESET_KINDS: readonly { id: string; label: string; match: RegExp }[] = [
  { id: 'games', label: 'a games or hobby business', match: /board ?game|tabletop|game|hobby|toy|puzzle|miniature|mod\b|mods\b|craft|cosplay|comic/i },
  { id: 'outdoor', label: 'outdoor work', match: /lawn|landscap|garden|tree|snow|outdoor|farm|nursery|pool|fence|deck/i },
  { id: 'trades', label: 'trades', match: /plumb|hvac|heat|cool|electric|roof|contract|construct|remodel|handyman|paint|mechanic|auto|weld|trades_field_service/i },
  // A clinic before cleaning: "teeth cleaning" is a dental practice.
  { id: 'clinic', label: 'a clinic or practice', match: /clinic|dental|dentist|teeth|health|medical|therap|chiro|vet|physio|counsel|clinic_practice/i },
  { id: 'cleaning', label: 'cleaning', match: /clean|maid|janitor|pressure|wash|laundry/i },
  { id: 'wellness', label: 'beauty and wellness', match: /salon|spa\b|beauty|barber|nail|lash|massage|yoga|fitness|gym|trainer|pilates|wellness/i },
  { id: 'professional', label: 'professional services', match: /\blaw\b|lawyer|attorney|legal|account|\btax|financ|insur|consult|bookkeep|real estate|realtor|professional_services/i },
  { id: 'food', label: 'food and drink', match: /restaurant|cafe|coffee|bakery|food|catering|\bbar\b|brew|pizza|kitchen|truck|retail_food_hospitality/i },
  { id: 'store', label: 'a store or shop', match: /store|shop|boutique|retail|gift|clothing|jewel|candle|store_shop/i },
  { id: 'creative', label: 'a creative business', match: /photo|design|studio|art\b|artist|music|film|video|wedding|event|florist|creative/i },
  { id: 'nonprofit', label: 'a non-profit', match: /nonprofit|non-profit|charity|church|ministry|foundation|volunteer/i },
  { id: 'software', label: 'a software or product company', match: /software|saas|\bapp\b|tech|platform|startup|software_product/i },
];

export const BRAND_PRESETS: Readonly<Record<string, readonly BrandPreset[]>> = Object.freeze({
  // The mockup's six (8 Dec 2026), named for the look only.
  games: [
    p('games-workshop', 'Tabletop workshop', "Sturdy and hands-on, like a maker's bench.", '#2F4B3A', '#F1E9DA', '#D9822B', 'Archivo Black', 'Work Sans', 'expert', 'line', true),
    p('games-night', 'Game night', 'Warm and welcoming, for families and friends.', '#1E2A5A', '#FFF6E0', '#F2B134', 'Fredoka', 'Nunito', 'friendly', 'filled'),
    p('games-rulebook', 'Rulebook classic', 'Calm and crafted, like a well-made rulebook.', '#3B2142', '#EFE6D2', '#2A9D8F', 'Playfair Display', 'Lora', 'expert', 'line'),
    p('games-bright', 'Bright pieces', 'Cheerful and loud, like a fresh box on the table.', '#0F766E', '#FEF3C7', '#EA580C', 'Lilita One', 'Rubik', 'friendly', 'filled'),
    p('games-sketch', 'Sketchbook', 'Personal and hand-made, like notes in the margin.', '#2E3440', '#F6F1E7', '#C2410C', 'Caveat', 'Quicksand', 'friendly', 'hand'),
    p('games-arcade', 'Arcade box', 'Bright and bold, like retro box art.', '#141B2D', '#E8F7FB', '#E11D48', 'Bungee', 'DM Sans', 'bold', 'filled', true),
  ],
  outdoor: [
    p('outdoor-field', 'Field and fence', 'Earthy and dependable, built for the outdoors.', '#14532D', '#F1F5E9', '#D97706', 'Oswald', 'Inter', 'expert', 'line', true),
    p('outdoor-fresh', 'Fresh cut', 'Bright and fresh, like a clean lawn on a sunny day.', '#166534', '#ECFDF5', '#65A30D', 'Montserrat', 'Open Sans', 'friendly', 'filled'),
    p('outdoor-timber', 'Timber yard', 'Rugged and warm, with wood and stone colors.', '#3F2E1F', '#F5EFE6', '#B45309', 'Archivo Black', 'Work Sans', 'bold', 'line', true),
    p('outdoor-garden', 'Garden notes', 'Gentle and hand-made, for growing things.', '#365314', '#FAFAF0', '#BE185D', 'Caveat', 'Nunito', 'friendly', 'hand'),
    p('outdoor-season', 'Four seasons', 'Calm and clear, for work all year round.', '#0F3D3E', '#EEF6F3', '#E0A100', 'Manrope', 'Inter', 'expert', 'line'),
    p('outdoor-trail', 'Trailhead', 'Strong and simple, like a sign at the trail.', '#1F2937', '#F3F4EF', '#16A34A', 'Bebas Neue', 'Lato', 'bold', 'filled', true),
  ],
  trades: [
    p('trades-blueprint', 'Blueprint', 'Clear and trusted, like a well-drawn plan.', '#1E3A8A', '#EFF4FF', '#F97316', 'Montserrat', 'Open Sans', 'expert', 'line'),
    p('trades-van', 'Van door', 'Bold and easy to spot from across the street.', '#111827', '#F9FAFB', '#FACC15', 'Anton', 'Inter', 'bold', 'filled', true),
    p('trades-toolbox', 'Toolbox', 'Sturdy and practical, for hands-on work.', '#7F1D1D', '#FEF2F2', '#1D4ED8', 'Archivo Black', 'Work Sans', 'expert', 'line', true),
    p('trades-neighbor', 'Friendly neighbor', 'Warm and local, the crew next door.', '#0E7490', '#ECFEFF', '#F59E0B', 'Poppins', 'Nunito', 'friendly', 'filled'),
    p('trades-steel', 'Steel and spark', 'Strong and modern, with a bright accent.', '#334155', '#F1F5F9', '#EA580C', 'Oswald', 'DM Sans', 'bold', 'line', true),
    p('trades-craft', 'Master craft', 'Careful and classic, for fine work.', '#3B2F2F', '#F7F3EE', '#0F766E', 'Playfair Display', 'Lato', 'expert', 'line'),
  ],
  cleaning: [
    p('cleaning-sparkle', 'Sparkle', 'Fresh and bright, like a room just cleaned.', '#0E7490', '#ECFEFF', '#22C55E', 'Poppins', 'Inter', 'friendly', 'filled'),
    p('cleaning-calm', 'Calm and clear', 'Quiet and tidy, nothing out of place.', '#1E3A5F', '#F5F9FC', '#38BDF8', 'Manrope', 'Open Sans', 'expert', 'line'),
    p('cleaning-bubbles', 'Bubbles', 'Cheerful and round, easy to smile at.', '#0369A1', '#F0F9FF', '#F472B6', 'Fredoka', 'Nunito', 'friendly', 'filled'),
    p('cleaning-crisp', 'Crisp linen', 'Simple and spotless, light and airy.', '#134E4A', '#F7FAF9', '#0EA5E9', 'DM Sans', 'Inter', 'expert', 'line'),
    p('cleaning-power', 'Power wash', 'Strong and direct, for the big jobs.', '#0F172A', '#E0F2FE', '#06B6D4', 'Oswald', 'Work Sans', 'bold', 'filled', true),
    p('cleaning-home', 'Home sweet home', 'Warm and personal, a caring touch.', '#5B21B6', '#FAF5FF', '#10B981', 'Quicksand', 'Lato', 'friendly', 'hand'),
  ],
  clinic: [
    p('clinic-care', 'Gentle care', 'Calm and reassuring, easy on the eyes.', '#0F766E', '#F0FDFA', '#0284C7', 'Nunito', 'Open Sans', 'friendly', 'line'),
    p('clinic-trust', 'Trusted practice', 'Clear and professional, people feel in good hands.', '#1E3A8A', '#F8FAFC', '#0D9488', 'Montserrat', 'Inter', 'expert', 'line'),
    p('clinic-fresh', 'Fresh air', 'Light and open, with a soft green.', '#166534', '#F7FEF9', '#0EA5E9', 'Manrope', 'Lato', 'friendly', 'filled'),
    p('clinic-classic', 'Classic clinic', 'Quiet and established, with a serif touch.', '#1F2937', '#F9FAFB', '#2563EB', 'Lora', 'Open Sans', 'expert', 'line'),
    p('clinic-bright', 'Bright smile', 'Friendly and upbeat, for families.', '#0369A1', '#F0F9FF', '#F59E0B', 'Poppins', 'Nunito', 'friendly', 'filled'),
    p('clinic-modern', 'Modern health', 'Simple and modern, nothing extra.', '#334155', '#F1F5F9', '#14B8A6', 'DM Sans', 'Inter', 'expert', 'line'),
  ],
  wellness: [
    p('wellness-calm', 'Quiet calm', 'Soft and restful, like a deep breath.', '#4C5B4A', '#F6F4EE', '#B7795A', 'Playfair Display', 'Lato', 'friendly', 'line'),
    p('wellness-glow', 'Glow', 'Warm and polished, a little luxury.', '#3F1D38', '#FBF4F6', '#C2410C', 'Libre Baskerville', 'Work Sans', 'expert', 'line'),
    p('wellness-energy', 'Energy', 'Strong and lively, ready to move.', '#111827', '#F3F4F6', '#E11D48', 'Bebas Neue', 'Rubik', 'bold', 'filled', true),
    p('wellness-bloom', 'Bloom', 'Fresh and gentle, with a floral touch.', '#831843', '#FDF2F8', '#16A34A', 'Lora', 'Nunito', 'friendly', 'hand'),
    p('wellness-studio', 'Studio', 'Clean and modern, simple lines.', '#1F2937', '#FAFAF9', '#0D9488', 'Manrope', 'DM Sans', 'expert', 'line'),
    p('wellness-sunny', 'Sunny', 'Bright and welcoming, full of warmth.', '#9A3412', '#FFF7ED', '#0891B2', 'Quicksand', 'Poppins', 'friendly', 'filled'),
  ],
  professional: [
    p('pro-counsel', 'Counsel', 'Established and steady, a firm handshake.', '#1F2937', '#F8F7F4', '#B45309', 'Playfair Display', 'Source Sans Pro', 'expert', 'line'),
    p('pro-ledger', 'Ledger', 'Precise and clear, every number in place.', '#0F2A4A', '#F4F7FB', '#0F766E', 'Libre Baskerville', 'Inter', 'expert', 'line'),
    p('pro-modern', 'Modern advisor', 'Fresh and approachable, plain words.', '#1E3A8A', '#F8FAFC', '#F59E0B', 'Montserrat', 'DM Sans', 'friendly', 'line'),
    p('pro-bold', 'Straight talk', 'Direct and confident, no fuss.', '#111827', '#F3F4F6', '#DC2626', 'Oswald', 'Work Sans', 'bold', 'filled', true),
    p('pro-quiet', 'Quiet office', 'Calm and careful, with soft colors.', '#334155', '#F8FAFC', '#6366F1', 'Manrope', 'Open Sans', 'expert', 'line'),
    p('pro-heritage', 'Heritage', 'Classic and warm, built to last.', '#3B2F2F', '#F7F3EE', '#1D4ED8', 'Merriweather', 'Lato', 'expert', 'line'),
  ],
  food: [
    p('food-bistro', 'Bistro', 'Warm and inviting, like a table by the window.', '#7C2D12', '#FFF7ED', '#15803D', 'Playfair Display', 'Lato', 'friendly', 'line'),
    p('food-street', 'Street food', 'Loud and fun, made to be seen.', '#111827', '#FEF9C3', '#EF4444', 'Bungee', 'Rubik', 'bold', 'filled', true),
    p('food-bakery', 'Fresh bakery', 'Soft and sweet, straight from the oven.', '#78350F', '#FFFBEB', '#DB2777', 'Fredoka', 'Nunito', 'friendly', 'filled'),
    p('food-chalk', 'Chalkboard', 'Hand-written and homely, like the daily specials.', '#1F2937', '#F5F5F4', '#F59E0B', 'Permanent Marker', 'Kalam', 'friendly', 'hand'),
    p('food-modern', 'Modern kitchen', 'Clean and simple, the food comes first.', '#14532D', '#F7FAF7', '#EA580C', 'Montserrat', 'Inter', 'expert', 'line'),
    p('food-diner', 'Corner diner', 'Retro and cheerful, a classic spot.', '#991B1B', '#FEF2F2', '#0369A1', 'Lilita One', 'Poppins', 'bold', 'filled'),
  ],
  store: [
    p('store-boutique', 'Boutique', 'Elegant and simple, made to show your products.', '#1F2937', '#FAF7F2', '#BE185D', 'Playfair Display', 'Work Sans', 'expert', 'line'),
    p('store-market', 'Market stall', 'Friendly and colorful, easy to browse.', '#0F766E', '#FEF3C7', '#EA580C', 'Fredoka', 'Rubik', 'friendly', 'filled'),
    p('store-clean', 'Clean shelves', 'Modern and tidy, nothing in the way.', '#111827', '#F9FAFB', '#2563EB', 'DM Sans', 'Inter', 'expert', 'line'),
    p('store-handmade', 'Handmade', 'Personal and crafted, made by hand.', '#7C2D12', '#FDF8F3', '#0F766E', 'Caveat', 'Quicksand', 'friendly', 'hand'),
    p('store-bold', 'Big sale', 'Bold and bright, made to stand out.', '#1E1B4B', '#EEF2FF', '#F43F5E', 'Anton', 'Poppins', 'bold', 'filled', true),
    p('store-classic', 'Classic shop', 'Warm and trusted, an old favorite.', '#3B2F2F', '#F7F3EE', '#B45309', 'Lora', 'Lato', 'expert', 'line'),
  ],
  creative: [
    p('creative-gallery', 'Gallery', 'Quiet and white, so your work stands out.', '#111827', '#FAFAFA', '#E11D48', 'Montserrat', 'Inter', 'expert', 'line', true),
    p('creative-studio', 'Studio light', 'Soft and warm, like natural light.', '#44403C', '#FAF7F2', '#D97706', 'Playfair Display', 'Lato', 'friendly', 'line'),
    p('creative-pop', 'Pop color', 'Playful and bright, full of energy.', '#312E81', '#FDF4FF', '#F59E0B', 'Lilita One', 'Rubik', 'bold', 'filled'),
    p('creative-sketch', 'Sketchbook', 'Personal and hand-made, like notes in the margin.', '#2E3440', '#F6F1E7', '#C2410C', 'Caveat', 'Quicksand', 'friendly', 'hand'),
    p('creative-editorial', 'Editorial', 'Classic and refined, like a fine magazine.', '#1C1917', '#F5F5F4', '#0F766E', 'Libre Baskerville', 'Work Sans', 'expert', 'line'),
    p('creative-poster', 'Poster', 'Bold and graphic, made to be noticed.', '#0F172A', '#FEF9C3', '#DC2626', 'Bebas Neue', 'DM Sans', 'bold', 'filled', true),
  ],
  nonprofit: [
    p('np-hope', 'Hope', 'Warm and hopeful, people come first.', '#6D28D9', '#FAF5FF', '#F59E0B', 'Merriweather', 'Open Sans', 'friendly', 'line'),
    p('np-community', 'Community', 'Friendly and open, everyone is welcome.', '#0F766E', '#F0FDFA', '#EA580C', 'Poppins', 'Nunito', 'friendly', 'filled'),
    p('np-steady', 'Steady hands', 'Trusted and clear, for serious work.', '#1E3A8A', '#F8FAFC', '#10B981', 'Montserrat', 'Lato', 'expert', 'line'),
    p('np-together', 'Together', 'Hand-made and personal, made with care.', '#9A3412', '#FFF7ED', '#2563EB', 'Kalam', 'Quicksand', 'friendly', 'hand'),
    p('np-action', 'Take action', 'Bold and direct, a call to act.', '#111827', '#F3F4F6', '#DC2626', 'Oswald', 'Inter', 'bold', 'filled', true),
    p('np-heritage', 'Heritage', 'Classic and calm, rooted and lasting.', '#3B2F2F', '#F7F3EE', '#0369A1', 'Lora', 'Open Sans', 'expert', 'line'),
  ],
  software: [
    p('sw-launch', 'Launch', 'Modern and bright, ready to go.', '#4F46E5', '#EEF2FF', '#06B6D4', 'Poppins', 'Inter', 'friendly', 'line'),
    p('sw-dark', 'Night mode', 'Sleek and focused, for people who build.', '#0F172A', '#F1F5F9', '#22D3EE', 'Manrope', 'DM Sans', 'expert', 'line'),
    p('sw-clear', 'Clear', 'Simple and calm, easy to understand.', '#1E3A8A', '#F8FAFC', '#F59E0B', 'Inter', 'Inter', 'expert', 'line'),
    p('sw-playful', 'Playful app', 'Round and friendly, easy to love.', '#7C3AED', '#FAF5FF', '#F97316', 'Fredoka', 'Nunito', 'friendly', 'filled'),
    p('sw-bold', 'Big idea', 'Bold and confident, built to stand out.', '#111827', '#F9FAFB', '#E11D48', 'Archivo Black', 'Work Sans', 'bold', 'filled', true),
    p('sw-green', 'Growth', 'Fresh and steady, numbers going up.', '#065F46', '#ECFDF5', '#2563EB', 'Montserrat', 'Open Sans', 'expert', 'line'),
  ],
  general: [
    p('gen-classic', 'Classic and clear', 'Clean and trusted, fits almost any business.', '#1D4ED8', '#F8FAFC', '#F59E0B', 'Montserrat', 'Inter', 'expert', 'line'),
    p('gen-warm', 'Warm welcome', 'Friendly and round, easy to like.', '#0F766E', '#FFF7ED', '#EA580C', 'Nunito', 'Open Sans', 'friendly', 'filled'),
    p('gen-bold', 'Bold and simple', 'Strong letters, one bright color.', '#111827', '#F3F4F6', '#E11D48', 'Oswald', 'Inter', 'bold', 'filled', true),
    p('gen-craft', 'Crafted', 'Calm and careful, with a classic serif.', '#3B2142', '#EFE6D2', '#2A9D8F', 'Playfair Display', 'Lora', 'expert', 'line'),
    p('gen-fresh', 'Fresh and modern', 'Light and bright, nothing extra.', '#334155', '#F1F5F9', '#14B8A6', 'DM Sans', 'Manrope', 'friendly', 'line'),
    p('gen-hand', 'Hand-made', 'Personal and warm, a human touch.', '#2E3440', '#F6F1E7', '#C2410C', 'Caveat', 'Quicksand', 'friendly', 'hand'),
  ],
});

/** Which set fits: the business kind key and the owner's own words (what you do, story, services, interview). Pure. */
export function presetKindFor(words: { kind?: string; industry?: string; description?: string; services?: readonly string[]; extra?: string }): string {
  const text = [words.industry, words.description, ...(words.services || []), words.extra].filter(Boolean).join(' ');
  // The owner's words first (a "board game shop" is a games business before it is a store), then the kind key.
  for (const k of PRESET_KINDS) if (k.match.test(text)) return k.id;
  for (const k of PRESET_KINDS) if (words.kind && k.match.test(words.kind)) return k.id;
  return 'general';
}

/** Every set IDA can show for this business, in order: its own kind's six, then the general six. Pure. */
export function presetPool(kind: string): BrandPreset[] {
  const own = BRAND_PRESETS[kind] || [];
  return kind === 'general' ? [...BRAND_PRESETS.general] : [...own, ...BRAND_PRESETS.general];
}

/** The 3 shown for this press of Shuffle (as often as they like: it goes round the pool). Pure. */
export function presetsShown(pool: readonly BrandPreset[], shuffle: number): BrandPreset[] {
  if (!pool.length) return [];
  const pages = Math.max(1, Math.ceil(pool.length / 3));
  const start = ((((shuffle | 0) % pages) + pages) % pages) * 3;
  const out = pool.slice(start, start + 3);
  for (let i = 0; out.length < 3 && i < pool.length; i++) if (!out.includes(pool[i])) out.push(pool[i]);
  return out;
}

export function presetById(id: string | null | undefined): BrandPreset | undefined {
  if (!id) return undefined;
  for (const list of Object.values(BRAND_PRESETS)) { const hit = list.find((x) => x.id === id); if (hit) return hit; }
  return undefined;
}

/* ── Voice, tagline, icons ─────────────────────────────────────────────── */

export const VOICES: readonly { id: BrandVoice; name: string }[] = [
  { id: 'friendly', name: 'Friendly' }, { id: 'expert', name: 'Expert' }, { id: 'bold', name: 'Bold' },
];

/** What the website's writing is asked to sound like for each voice (arion-api reads the same words). */
export const VOICE_WORDS: Readonly<Record<BrandVoice, string>> = Object.freeze({
  friendly: 'friendly, warm and plain-spoken',
  expert: 'expert, clear and calm',
  bold: 'bold, short and confident',
});

const cap = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

/** A sample line in each voice, from the business's own name and what it does (nothing else is claimed). Pure. */
export function voiceLine(v: BrandVoice, name: string, industry: string): string {
  const n = name.trim() || 'Your business';
  const what = industry.trim();
  if (v === 'friendly') return `Hi, we're ${n}. Come and see what we can do for you.`;
  if (v === 'expert') return what ? `${n} offers ${what.toLowerCase()}. Here is what to expect and how it works.` : `${n}. Here is what to expect and how it works.`;
  return what ? `${cap(what)}. Your way. ${n}.` : `Your way. ${n}.`;
}

/** Up to 3 tagline ideas made only from the owner's words: what they do, their services, their towns. Pure. */
export function taglineIdeas(b: { name?: string; industry?: string; services?: readonly string[]; cities?: readonly string[] }): string[] {
  const what = String(b.industry || '').trim();
  const services = (b.services || []).map((s) => String(s).trim()).filter(Boolean);
  const city = String(b.cities?.[0] || '').trim();
  const out: string[] = [];
  if (what) out.push(city ? `${cap(what)} in ${city}` : cap(what));
  if (services.length >= 2) out.push(services.length === 2 ? `${services[0]} and ${services[1]}` : `${services[0]}, ${services[1]} and ${services[2]}`);
  else if (services.length === 1 && services[0].toLowerCase() !== what.toLowerCase()) out.push(cap(services[0]));
  if (b.name?.trim() && what) out.push(`${b.name.trim()}: ${what.toLowerCase()}`);
  const seen = new Set<string>();
  return out.map((t) => t.slice(0, 70)).filter((t) => { const k = t.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 3);
}

export const ICON_STYLES: readonly { id: IconStyle; name: string }[] = [
  { id: 'none', name: 'None' }, { id: 'line', name: 'Line' }, { id: 'filled', name: 'Filled' }, { id: 'hand', name: 'Hand-drawn' },
];
export const DEFAULT_ICON_STYLE: IconStyle = 'line';
export const DEFAULT_VOICE: BrandVoice = 'friendly';

/** The word logo's words: the business name, in capitals when asked. Pure. */
export function wordLogoText(name: string, upper: boolean): string {
  const n = name.trim() || 'Your business';
  return upper ? n.toUpperCase() : n;
}

/** Initials for the sample picture logos (2 letters at most). Pure. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w));
  if (!words.length) return 'YB';
  return (words.length === 1 ? words[0].slice(0, 2) : words[0][0] + words[1][0]).toUpperCase();
}

/* ── What the step sends with the build (and keeps in the draft) ────── */

export interface BrandChoices {
  start?: BrandStart;
  presetId?: string | null;
  voice?: BrandVoice;
  iconStyle?: IconStyle;
  wordLogoUpper?: boolean;
  /** Skip for now (or IDA's first option never picked): Brand kit says "Not picked yet" (pick 8). */
  notPickedYet?: boolean;
}

/** Skip for now, or decide-for-me with nothing picked: the brand is IDA's first pick, not the owner's. Pure. */
export function notPickedYet(c: BrandChoices): boolean {
  return c.start === 'skip' || (c.start === 'decide' && !c.presetId);
}

/** A preset as the patch the step applies (colors, fonts, voice, icons, capitals). Pure. */
export function presetPatch(pr: BrandPreset): { colors: BrandColors; fonts: { heading: string; body: string }; voice: BrandVoice; iconStyle: IconStyle; wordLogoUpper: boolean } {
  return { colors: { ...pr.colors }, fonts: { heading: pr.head, body: pr.text }, voice: pr.voice, iconStyle: pr.icons, wordLogoUpper: !!pr.upper };
}

/* ── The Brand kit card ($9.99 once, pick 4) ───────────────────────────── */

/**
 * What the Brand kit card offers (arion-api GET {build}/brand-kit):
 *   included     ARION Standard and up: nothing to buy, the kit is theirs
 *   purchased    the website bought it: its kit is being made, or ready
 *   for_sale     the setting BRAND_KIT_SALE=on is set on arion-api: Add Brand kit opens checkout
 *   coming_soon  not on sale yet: the button says Coming soon, and "Tell me when it is ready" records interest
 */
export type KitLogoKind = 'Badge' | 'Monogram' | 'Emblem';
export interface KitLogo { id: string; kind: KitLogoKind; palette: number; fonts: number }
export interface BrandKitMade { status: 'making' | 'ready' | 'failed'; logos: KitLogo[]; pickedLogo: string | null }
export interface BrandKitOffer { state: 'included' | 'purchased' | 'for_sale' | 'coming_soon'; priceCents: number | null; kit: BrandKitMade | null }

export const COMING_SOON_OFFER: BrandKitOffer = { state: 'coming_soon', priceCents: null, kit: null };

const KIT_KINDS: readonly KitLogoKind[] = ['Badge', 'Monogram', 'Emblem'];

function readKit(v: unknown): BrandKitMade | null {
  if (!v || typeof v !== 'object') return null;
  const k = v as Record<string, unknown>;
  const status = k.status === 'ready' || k.status === 'failed' ? k.status : 'making';
  const logos = (Array.isArray(k.logos) ? k.logos : []).flatMap((x): KitLogo[] => {
    const l = x && typeof x === 'object' ? (x as Record<string, unknown>) : {};
    if (typeof l.id !== 'string' || !KIT_KINDS.includes(l.kind as KitLogoKind)) return [];
    return [{ id: l.id, kind: l.kind as KitLogoKind, palette: Number.isInteger(l.palette) ? (l.palette as number) : 0, fonts: Number.isInteger(l.fonts) ? (l.fonts as number) : 0 }];
  });
  return { status, logos: status === 'ready' ? logos : [], pickedLogo: typeof k.pickedLogo === 'string' ? k.pickedLogo : null };
}

/** A server answer as an offer; anything unreadable is Coming soon (never a button that cannot work). Pure. */
export function readOffer(v: unknown): BrandKitOffer {
  const o = v && typeof v === 'object' ? (v as Record<string, unknown>) : {};
  const state = o.state === 'included' || o.state === 'for_sale' || o.state === 'purchased' ? o.state : 'coming_soon';
  const cents = Number.isInteger(o.priceCents) && (o.priceCents as number) > 0 ? (o.priceCents as number) : null;
  const kit = state === 'included' || state === 'purchased' ? readKit(o.kit) || { status: state === 'included' ? 'ready' : 'making', logos: [], pickedLogo: null } : null;
  return { state, priceCents: cents, kit };
}

/**
 * The card's one state, from the offer and how the owner came back from checkout (?brand_kit=paid | cancelled):
 *   coming_soon | for_sale | paid_making ("Paid. Your Brand kit is being made.") | ready | included | failed
 * Back from a paid checkout before OLIVER's webhook has reached arion is "paid_making" too. Pure.
 */
export type KitCardState = 'coming_soon' | 'for_sale' | 'paid_making' | 'ready' | 'included' | 'failed';
export function kitCardState(offer: BrandKitOffer, back: 'paid' | 'cancelled' | null): KitCardState {
  if (offer.state === 'included') return 'included';
  if (offer.state === 'purchased') return offer.kit?.status === 'ready' ? 'ready' : offer.kit?.status === 'failed' ? 'failed' : 'paid_making';
  if (back === 'paid') return 'paid_making';
  return offer.state;
}

/** How the owner came back from the Brand kit checkout (oliver-api adds brand_kit=paid | cancelled). Pure. */
export function backFromCheckout(search: string): 'paid' | 'cancelled' | null {
  const v = new URLSearchParams(search).get('brand_kit');
  return v === 'paid' || v === 'cancelled' ? v : null;
}

export function priceWords(cents: number | null): string {
  if (cents === null) return '';
  return `$${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`;
}

export const KIT_WORDS = Object.freeze({
  tag: 'Optional',
  title: 'Want a picture logo?',
  lines: ['3 picture logos IDA draws in your colors', 'A one-page brand guide (logo, colors, fonts, voice)', 'Free with ARION Standard'],
  see: 'See what is in it',
  notNow: 'Not now',
  enough: 'Your free brand above is complete without it.',
  hidden: 'Brand kit hidden.',
  showAgain: 'Show it again',
  sheetTitle: 'Brand kit: what you get',
  sheetLead: 'Made by IDA from your interview and the colors and fonts you picked here. Shown with your current picks.',
  tabLogos: '3 picture logos',
  tabGuide: 'One-page brand guide',
  samples: 'Samples. Your real three are drawn by IDA after you add the kit; you pick one, and you can still change colors later.',
  body: 'Pick one of the 3 picture logos (or keep your word logo) and download the brand guide as a PDF. Included free with ARION Standard.',
  plans: 'On ARION Standard? It is included',
  comingSoon: 'Coming soon',
  tellMe: 'Tell me when it is ready',
  told: 'Thanks. We will email you when the Brand kit is ready.',
  noEmail: 'Add your email on the first step (Your business) and we will tell you when it is ready.',
  included: 'Included with your plan. Pick one of your 3 picture logos (or keep your word logo) and download the brand guide as a PDF.',
  carriesOn: 'Your sign-up carries on after paying.',
  // After paying (B1 approved 8 Dec 2026): the card's own words for each state.
  paidMaking: 'Paid. Your Brand kit is being made.',
  paidMakingNote: 'This takes a few seconds. You can carry on with your sign-up; the card updates by itself.',
  readyTitle: 'Your Brand kit is ready',
  readyLine: 'Your 3 picture logos and your one-page brand guide, in your colors and fonts.',
  includedTitle: 'Brand kit: included with your plan',
  open: 'See your Brand kit',
  sheetReadyTitle: 'Your Brand kit',
  sheetReadyLead: 'Drawn in the colors and fonts you picked here. Change them and your logos change with them.',
  useLogo: 'Use this logo',
  usingLogo: 'Saving...',
  inUse: 'Your logo now',
  used: 'Saved as your logo. It is in your Media Library and your Brand kit.',
  guidePdf: 'Download the brand guide (PDF)',
  failed: 'Your Brand kit did not finish. You paid, so we will sort it out: tell us and we will make it by hand.',
  cancelled: 'Checkout closed. Nothing was charged.',
  bought: 'Bought',
});
