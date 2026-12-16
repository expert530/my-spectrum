/**
 * @file components/SourceBadge.tsx
 * @description Static source attribution pill for a support strategy.
 *
 * The full organisation name is exposed to assistive technology and via a
 * native title, so no hover/focus-only tooltip (WCAG 1.4.13) is needed.
 */

import type { ReactElement } from 'react';
import type { Strategy } from '@/types';

const FULL_NAMES: Record<Strategy['source'], string> = {
  CHADD: 'Children and Adults with ADHD (CDC-funded)',
  Understood: 'Understood.org — Learning Differences Resource',
  ASAN: 'Autistic Self Advocacy Network',
};

interface SourceBadgeProps {
  source: Strategy['source'];
}

export default function SourceBadge({ source }: SourceBadgeProps): ReactElement {
  const fullName = FULL_NAMES[source] ?? source;
  return (
    <span className={`source-badge source-badge--${source.toLowerCase()}`} title={fullName}>
      <span aria-hidden="true">{source}</span>
      <span className="visually-hidden">Source: {fullName}</span>
    </span>
  );
}
