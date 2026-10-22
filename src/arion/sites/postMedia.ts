/**
 * arion/sites/postMedia.ts — pictures the platform keeps for a website are
 * written /media/<file> in a post (the published site serves them there); the
 * post editor shows them from arion-api's public media route
 * (/public/site-media/<site>/media/<file>) and writes them back as /media/.
 */

/** A stored post body, with its kept pictures pointed at the address the editor can show. */
export function mediaShown(html: string, base: string): string {
  return html.replace(/(<img[^>]*\bsrc=")\/media\//g, `$1${base}/media/`);
}

/** The editor's body, with its kept pictures written back as /media/. */
export function mediaStored(html: string, base: string): string {
  return base ? html.split(`src="${base}/media/`).join('src="/media/') : html;
}
