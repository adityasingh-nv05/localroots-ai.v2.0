import Link from 'next/link';
export default function NotFound() {
  return (
    <div className="container-page py-24 text-center">
      <p className="text-sm font-semibold text-brand-700">404</p>
      <h1 className="mt-2 text-3xl">We could not find that page</h1>
      <p className="mt-2 text-ink-500">The business or page may have been moved, or it is not published yet.</p>
      <div className="mt-6 flex justify-center gap-3"><Link className="btn-primary" href="/explore">Explore businesses</Link><Link className="btn-outline" href="/">Home</Link></div>
    </div>
  );
}
