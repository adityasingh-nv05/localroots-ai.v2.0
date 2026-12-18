import type { Metadata } from 'next';
import Link from 'next/link';
import { STORIES } from '@/lib/showcase';

export const metadata: Metadata = {
  title: 'Stories from the lanes',
  description: 'Editorial dispatches from India’s block-printers, wooden toy turners, silk weavers and neighborhood kitchens.',
};

export default function StoriesPage() {
  return (
    <div className="bg-cream-100 py-12 lg:py-16">
      <div className="container-wide">
        <h1 className="font-display text-4xl font-bold text-indigo-950 sm:text-5xl">
          Stories from the lanes
        </h1>
        <p className="mt-2 max-w-2xl text-base text-ink-700">
          Long-form notes from the workshops, breakfast counters and family courtyards behind LocalRoots AI.
        </p>

        <div className="mt-10 space-y-12">
          {STORIES.map((st) => (
            <article
              key={st.slug}
              id={st.slug}
              className="grid items-center gap-8 rounded-2xl border border-cream-300 bg-white p-6 shadow-card lg:grid-cols-[1.1fr_1fr] lg:p-8"
            >
              <div
                className="aspect-[16/10] overflow-hidden rounded-xl shadow-sm"
                style={{ background: st.gradient }}
              >
                {st.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={st.image} alt={st.title} className="h-full w-full object-cover" />
                )}
              </div>
              <div>
                <p className="text-xs font-semibold text-teal-600">
                  {st.state} · {st.readTime}
                </p>
                <h2 className="mt-2 font-display text-3xl font-bold leading-tight text-indigo-950">
                  {st.title}
                </h2>
                <p className="mt-1 text-xs font-medium text-ink-500">{st.byline}</p>
                <div className="mt-4 space-y-3 text-sm leading-relaxed text-ink-700">
                  {st.body.map((para, i) => (
                    <p key={i}>{para}</p>
                  ))}
                </div>
                <Link
                  href={`/states/${st.stateCode.toLowerCase()}`}
                  className="btn-turmeric mt-6 px-5 py-2.5"
                >
                  Explore {st.state}
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
