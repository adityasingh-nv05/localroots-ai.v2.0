import type { Metadata } from 'next';
import Link from 'next/link';
import { ALL_INDIA_STATES, LOCAL_SCRIPT_NAMES } from '@/lib/india-geo';

export const metadata: Metadata = {
  title: 'All 36 States and Union Territories',
  description: 'Explore genuine local shops, crafts, kitchens and makers across every state and union territory in India.',
};

export default function StatesPage() {
  const states = ALL_INDIA_STATES.filter((s) => s.type === 'state');
  const uts = ALL_INDIA_STATES.filter((s) => s.type === 'union_territory');

  return (
    <div className="container-wide py-12">
      <h1 className="font-display text-4xl font-bold text-indigo-950 sm:text-5xl">
        All of India, one state at a time
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-ink-700">
        28 states and 8 union territories — each with its own kitchens, looms, workshops and verified local businesses.
      </p>

      <section className="mt-10">
        <h2 className="font-display text-2xl font-bold text-indigo-950">States (28)</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {states.map((s) => (
            <li key={s.code}>
              <Link
                href={`/states/${s.code.toLowerCase()}`}
                className="flex items-baseline justify-between gap-2 rounded-xl border border-cream-300 bg-white px-4 py-3.5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-900/30 hover:shadow-card"
              >
                <span className="font-display text-lg font-bold text-indigo-950">{s.name}</span>
                <span className="font-kn text-xs text-ink-500">{LOCAL_SCRIPT_NAMES[s.code]}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12">
        <h2 className="font-display text-2xl font-bold text-indigo-950">Union Territories (8)</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {uts.map((s) => (
            <li key={s.code}>
              <Link
                href={`/states/${s.code.toLowerCase()}`}
                className="flex items-baseline justify-between gap-2 rounded-xl border border-cream-300 bg-white px-4 py-3.5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-900/30 hover:shadow-card"
              >
                <span className="font-display text-base font-bold text-indigo-950">{s.name}</span>
                <span className="font-kn text-xs text-ink-500">{LOCAL_SCRIPT_NAMES[s.code]}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
