'use client';
import { DepthParallax } from './ScrollChoreography';

/** Right-side 3D parallax editorial photo collage for the Home hero (matches mockup). */
export function HomeHeroShowcase() {
  return (
    <div className="lr-stage-3d relative mx-auto h-[420px] w-full max-w-[490px] sm:h-[470px]">
      {/* Faint decorative Devanagari/Kannada watermark behind arch */}
      <span
        aria-hidden
        className="pointer-events-none select-none font-kn-serif text-[130px] leading-none text-indigo-900/[0.04] absolute -left-6 top-6"
      >
        ಭಾರತ
      </span>

      {/* Primary tall arch photograph: Hampi stone chariot */}
      <DepthParallax speed={0.045} tiltY={-2} className="absolute left-1/2 top-2 w-[62%] -translate-x-1/2 sm:left-[18%] sm:translate-x-0">
        <div className="lr-arch relative aspect-[3/4.2] overflow-hidden shadow-lift ring-1 ring-cream-300">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/hampi.jpg"
            alt="Hampi stone chariot temple in Karnataka at first light"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-indigo-950/70 via-indigo-950/15 to-transparent px-4 pb-16 pt-12 text-center text-white">
            <p className="text-[11px] font-medium leading-tight text-white/95">
              Hampi stone chariot · Karnataka
            </p>
          </div>
        </div>
      </DepthParallax>

      {/* Top-right floating indigo disc with texture */}
      <DepthParallax speed={0.09} tiltX={4} className="absolute right-1 top-8 hidden sm:block">
        <div className="h-28 w-28 overflow-hidden rounded-full bg-gradient-to-br from-indigo-400 via-indigo-600 to-indigo-900 shadow-lift ring-4 ring-cream-100">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/kerala.jpg"
            alt="Kerala backwaters at morning mist"
            className="h-full w-full object-cover opacity-90"
          />
        </div>
      </DepthParallax>

      {/* Circular turmeric trust seal overlapping left side of arch */}
      <DepthParallax speed={0.11} className="absolute left-[4%] top-[52%] z-20 sm:left-[8%]">
        <div className="flex h-20 w-20 flex-col items-center justify-center rounded-full bg-turmeric-400 text-center text-indigo-950 shadow-lift ring-4 ring-cream-100">
          <span className="font-display text-xs font-extrabold leading-tight">Checked</span>
          <span className="text-[10px] font-semibold leading-tight">by people</span>
        </div>
      </DepthParallax>

      {/* Bottom-left editorial square card: Filter coffee */}
      <DepthParallax speed={0.075} tiltY={4} className="absolute bottom-2 left-0 z-10 w-[34%] sm:left-0">
        <div className="overflow-hidden rounded-xl bg-madder-600 shadow-lift ring-2 ring-cream-50">
          <div className="relative aspect-[4/4.3]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/filter-coffee.jpg"
              alt="Brass tumbler and davara of South Indian filter coffee"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-indigo-950/85 to-transparent p-2.5 text-white">
              <p className="text-[10px] font-semibold leading-tight">
                Filter coffee · Bengaluru
              </p>
            </div>
          </div>
        </div>
      </DepthParallax>

      {/* Bottom-right editorial square card: Bagru block printing */}
      <DepthParallax speed={0.085} tiltY={-4} className="absolute bottom-0 right-0 z-10 w-[34%] sm:right-0">
        <div className="overflow-hidden rounded-xl bg-rani-600 shadow-lift ring-2 ring-cream-50">
          <div className="relative aspect-[4/4.1]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/bagru.jpg"
              alt="Master artisan block-printing cotton cloth in Bagru"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-indigo-950/85 to-transparent p-2.5 text-white">
              <p className="text-[10px] font-semibold leading-tight">
                Block-printers · Bagru
              </p>
            </div>
          </div>
        </div>
      </DepthParallax>
    </div>
  );
}
