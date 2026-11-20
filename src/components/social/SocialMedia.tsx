// SocialMedia - how a social draft's reel and carousel are drawn, in ONE place (20 Nov 2026):
// Social Hub > Drafts, the Needs you card and anything that draws a draft use these two, so a reel
// plays and a carousel swipes the same way everywhere.
//
//   ReelPlayer     the reel's MP4 (muted, looping, click to pause) at 9:16; with no MP4 yet, the words
//                  of each screen as the reel will show them
//   CarouselStrip  the slides side by side, scrolling and snapping (swipe on a phone), with Previous /
//                  Next, dots, and "Slide 2 of 5"
import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function ReelPlayer({ videoUrl, screens = [], title, className = "max-w-[220px]" }: { videoUrl: string | null; screens?: string[]; title?: string | null; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  if (videoUrl) {
    return (
      <video
        ref={ref} src={videoUrl} muted autoPlay loop playsInline
        onClick={() => { const v = ref.current; if (v) { if (v.paused) void v.play(); else v.pause(); } }}
        className={`aspect-[9/16] w-full ${className} rounded-lg bg-slate-900 object-cover`}
        aria-label={`Reel "${title || "untitled"}", 10 seconds, no sound. Click to pause.`}
        data-draft-video
      />
    );
  }
  // No MP4 yet (made by code on our side; or it could not be made): the screens' words, as the reel will show them.
  return (
    <div className={`flex aspect-[9/16] w-full ${className} flex-col justify-center gap-2 rounded-lg bg-slate-800 p-3 text-center text-white`} data-draft-screens-preview>
      {screens.map((s, i) => <p key={i} className="text-sm font-bold leading-snug">{s}</p>)}
      <p className="mt-2 text-[10px] uppercase tracking-wide text-slate-300">0:10 · No sound</p>
    </div>
  );
}

export function CarouselStrip({ slides, title, className = "max-w-[420px]" }: { slides: string[]; title?: string | null; className?: string }) {
  const [at, setAt] = useState(0);
  const scroller = useRef<HTMLDivElement>(null);
  if (!slides.length) return null;
  const go = (n: number) => {
    const i = Math.max(0, Math.min(slides.length - 1, n));
    setAt(i);
    const el = scroller.current;
    if (el && el.scrollTo) el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  };
  return (
    <div className={`relative mx-auto w-full ${className}`} data-carousel-strip data-slide-count={slides.length} role="group" aria-roledescription="carousel" aria-label={`Carousel "${title || "untitled"}", ${slides.length} slides`}>
      <div
        ref={scroller}
        onScroll={(e) => { const el = e.currentTarget; if (el.clientWidth) setAt(Math.round(el.scrollLeft / el.clientWidth)); }}
        className="flex snap-x snap-mandatory overflow-x-auto rounded-lg bg-slate-100"
      >
        {slides.map((u, i) => (
          <img key={u} src={u} alt={`Slide ${i + 1} of ${slides.length}`} loading={i === 0 ? "eager" : "lazy"} className="aspect-[4/5] w-full flex-shrink-0 snap-center object-cover" data-carousel-slide />
        ))}
      </div>
      {slides.length > 1 && (
        <>
          <button type="button" onClick={() => go(at - 1)} disabled={at === 0} aria-label="Previous slide" className="absolute left-1.5 top-[40%] rounded-full bg-white/90 p-1 text-slate-800 shadow disabled:opacity-30" data-carousel-prev><ChevronLeft className="h-4 w-4" /></button>
          <button type="button" onClick={() => go(at + 1)} disabled={at >= slides.length - 1} aria-label="Next slide" className="absolute right-1.5 top-[40%] rounded-full bg-white/90 p-1 text-slate-800 shadow disabled:opacity-30" data-carousel-next><ChevronRight className="h-4 w-4" /></button>
          <div className="mt-1.5 flex items-center justify-center gap-1" aria-hidden>
            {slides.map((u, i) => <span key={u} className={`h-1.5 w-1.5 rounded-full ${i === at ? "bg-slate-800" : "bg-slate-300"}`} />)}
          </div>
        </>
      )}
      <p className="mt-0.5 text-center text-[11px] text-slate-500" data-carousel-count>Slide {Math.min(at + 1, slides.length)} of {slides.length}</p>
    </div>
  );
}
