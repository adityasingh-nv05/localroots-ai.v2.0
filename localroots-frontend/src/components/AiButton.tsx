import { Sparkles } from 'lucide-react';

/** Placeholder for the AI assistant. It becomes a real button when the AI phase is built. */
export function AiButton({ label }: { label: string }) {
  return (
    <button type="button" disabled className="btn-outline mt-2 text-sm" title="The AI assistant arrives in the final phase of the project" aria-describedby="ai-soon">
      <Sparkles className="h-4 w-4 text-saffron-500" aria-hidden /> {label} <span id="ai-soon" className="rounded bg-saffron-100 px-1.5 text-xs text-saffron-700">coming soon</span>
    </button>
  );
}
