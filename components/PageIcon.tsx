// v214: the coloured icon in the head of a page. The head itself is <div className="page-head ph tone-…">, so every page has its own colour.
import type {LucideIcon} from 'lucide-react';

export function PageIcon({icon: I}: {icon: LucideIcon}) {
  return <span className="ph-ic" aria-hidden="true"><I size={26}/></span>;
}
