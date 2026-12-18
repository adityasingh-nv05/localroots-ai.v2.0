import Link from 'next/link';
import indiaData from '@svg-maps/india';
import { getStateMeta, SVG_TO_ISO } from '@/lib/india-geo';

export function StateArchCard({ code }: { code: string }) {
  const meta = getStateMeta(code);
  const svgLoc = indiaData.locations.find((l) => (SVG_TO_ISO[l.id] ?? l.id.toUpperCase()) === meta.code);
  const b = meta.bboxSvg;

  return (
    <Link
      href={`/states/${meta.code.toLowerCase()}`}
      className="group flex flex-col focus-visible:outline-none"
    >
      <div className="relative">
        <div
          className="lr-arch relative aspect-[3/4.05] overflow-hidden shadow-card ring-1 ring-cream-300/90 transition duration-300 group-hover:-translate-y-1.5 group-hover:shadow-lift"
          style={{ background: meta.gradient }}
        >
          {meta.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={meta.image}
              alt={`${meta.name} heritage`}
              loading="lazy"
              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center">
              <span className="font-poster text-5xl text-white/35">{meta.code}</span>
              <span className="font-kn-serif mt-2 text-lg text-white/75">{meta.localName}</span>
            </div>
          )}
        </div>

        {/* Crisp circular state silhouette badge sitting cleanly outside arch overflow */}
        {svgLoc && (
          <span
            className="absolute right-1.5 top-2 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-indigo-950 p-1.5 shadow-md ring-2 ring-cream-100 transition duration-300 group-hover:-translate-y-1.5"
            aria-hidden
          >
            <svg viewBox={`${b.x} ${b.y} ${b.w} ${b.h}`} className="h-full w-full">
              <path d={svgLoc.path} fill="#f0ab1d" stroke="#f0ab1d" strokeWidth="4" />
            </svg>
          </span>
        )}
      </div>

      <div className="mt-3">
        <h3 className="font-display text-lg font-bold leading-tight text-indigo-950 group-hover:text-teal-700">
          {meta.name}
        </h3>
        <p className="font-kn-serif text-sm font-medium text-indigo-800">
          {meta.localName}
        </p>
        <p className="mt-0.5 text-[11px] text-ink-500">
          {meta.placesCount.toLocaleString('en-IN')} places · {meta.artisansCount} artisans
        </p>
      </div>
    </Link>
  );
}
