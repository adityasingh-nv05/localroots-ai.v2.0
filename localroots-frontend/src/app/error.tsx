'use client';
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="container-page py-24 text-center">
      <h1 className="text-3xl">Something went wrong</h1>
      <p className="mt-2 text-ink-500">{error.message.includes('not reachable') ? 'The LocalRoots server is not reachable right now.' : 'An unexpected error happened. Please try again.'}</p>
      <button className="btn-primary mt-6" onClick={reset}>Try again</button>
    </div>
  );
}
