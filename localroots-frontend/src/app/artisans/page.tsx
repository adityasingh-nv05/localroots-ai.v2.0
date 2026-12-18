import type { Metadata } from 'next';
import Link from 'next/link';
import { ARTISANS } from '@/lib/showcase';

export const metadata: Metadata = {
  title: 'Artisans — The people behind the work',
  description: 'Meet the weavers, metalworkers, painters and embroiderers keeping India’s regional crafts alive.',
};

export default function ArtisansPage() {
  return (
    <div className="bg-rani-500 py-14 text-white lg:py-20">
      <div className="container-wide">
        <h1 className="font-display text-4xl font-bold text-white sm:text-5xl">
          The people behind the work
        </h1>
        <p className="mt-2 max-w-2xl text-base text-rani-100">
          Direct introductions to independent Indian craftspeople and studio founders — with zero middlemen.
        </p>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {ARTISANS.map((a) => (
            <article
              key={a.id}
              id={a.id}
              className="flex flex-col gap-5 rounded-2xl bg-indigo-950/90 p-6 shadow-lift ring-1 ring-white/15 sm:flex-row sm:items-center"
            >
              <div
                className="flex h-28 w-28 shrink-0 items-center justify-center rounded-full shadow-md ring-4 ring-white/80"
                style={{ background: a.ringGradient }}
              >
                <span className="font-poster text-3xl text-white">{a.initials}</span>
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-2xl font-bold text-white">{a.name}</h2>
                <p className="text-xs font-semibold text-turmeric-400">{a.craft}</p>
                <p className="mt-2 text-sm leading-relaxed text-indigo-100">{a.bio}</p>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <span className="text-xs text-indigo-300">{a.place}</span>
                  <Link
                    href={`/states/${a.stateCode.toLowerCase()}`}
                    className="btn-turmeric px-4 py-1.5 text-xs"
                  >
                    See places nearby
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
