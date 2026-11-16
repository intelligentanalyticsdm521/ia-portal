// socialNetworkMedia.ts - what each network can publish with a post's attachments
// (16 Nov 2026, D-SOCIAL-LINKEDIN-TEXT-ONLY; Brandon's coordinator: "make the
// composer stop offering anything a network can't publish").
//
// The composer greys a destination this returns a reason for, says the reason
// beside it, and drops it from the ticked destinations, so a post is never sent
// to a network that would fail it. The rules are the publishers' (arion-func
// src/shared/socialPublishers.js publishLinkedIn, from LinkedIn's Images API and
// Videos API, view=li-lms-2026-10):
//   LinkedIn  text; or 1 to 20 pictures (JPG, PNG or GIF); or ONE video (MP4).
//             Never pictures and a video together.
// Stories and Reels (Facebook and Instagram only) are the content-type rule,
// kept where it was in the composer.
//
// PURE: no React (test/social-composer-network-media.test.mjs).

export interface AttachmentLike {
  kind: string;
  mime_type?: string | null;
}

export const LINKEDIN_MAX_PICTURES = 20;
const LINKEDIN_PICTURE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/gif"];

/** A video attachment: kind video, or a video/* type. */
export function isVideo(a: AttachmentLike): boolean {
  return a.kind === "video" || /^video\//i.test(String(a.mime_type || ""));
}

/**
 * Why this network cannot publish these attachments, in a few words for the
 * destination box, or null when it can.
 */
export function mediaProblem(platform: string, attachments: AttachmentLike[]): string | null {
  if (platform !== "linkedin") return null;
  const videos = attachments.filter(isVideo);
  const pictures = attachments.filter((a) => !isVideo(a));
  if (videos.length && pictures.length) return "Pictures or one video, not both";
  if (videos.length > 1) return "One video per post";
  if (videos.length === 1) {
    const t = String(videos[0].mime_type || "").toLowerCase();
    if (t && t !== "video/mp4") return "MP4 videos only";
  }
  if (pictures.length > LINKEDIN_MAX_PICTURES) return `Up to ${LINKEDIN_MAX_PICTURES} pictures`;
  const odd = pictures.find((p) => {
    const t = String(p.mime_type || "").toLowerCase();
    return t && !LINKEDIN_PICTURE_TYPES.includes(t);
  });
  if (odd) return "JPG, PNG or GIF pictures only";
  return null;
}
