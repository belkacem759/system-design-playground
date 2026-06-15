import type { ConceptResource, ResourceKind } from '../data/concepts';

const KIND_ICON: Record<ResourceKind, string> = {
  book: '📘',
  paper: '📄',
  blog: '✍',
  docs: '🔗',
};

// Renders the "go deeper" external references for a concept.
export function ResourceLinks({ resources }: { resources: ConceptResource[] }) {
  if (resources.length === 0) return null;
  return (
    <ul className="mt-1.5 flex flex-col gap-0.5">
      {resources.map((res, i) => (
        <li key={i} className="text-[11px] leading-snug">
          <span aria-hidden className="mr-1">
            {KIND_ICON[res.kind]}
          </span>
          <a
            href={res.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent3 underline decoration-dotted underline-offset-2 hover:text-accent"
          >
            {res.label}
          </a>
        </li>
      ))}
    </ul>
  );
}
