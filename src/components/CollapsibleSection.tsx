/**
 * @file components/CollapsibleSection.tsx
 * @description Reusable collapsible section component with smooth animations
 *
 * Features:
 * - Smooth height transition on expand/collapse
 * - Rotating chevron indicator
 * - Preview text shown when collapsed
 * - Accessible with aria-expanded
 */

import { useState, type ReactElement, type ReactNode } from 'react';

interface CollapsibleSectionProps {
  /** Section ID for navigation anchoring */
  id: string;
  /** Section title text */
  title: string;
  /** Emoji or icon to display */
  icon: string;
  /** Preview text shown when collapsed */
  previewText: string;
  /** Whether section starts expanded */
  defaultExpanded?: boolean;
  /** Section content */
  children: ReactNode;
  /** Optional className for custom styling */
  className?: string;
}

/**
 * CollapsibleSection Component
 *
 * A section that can be expanded/collapsed with smooth animations.
 * Shows a preview description when collapsed.
 */
export default function CollapsibleSection({
  id,
  title,
  icon,
  previewText,
  defaultExpanded = false,
  children,
  className = '',
}: CollapsibleSectionProps): ReactElement {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  return (
    <section
      id={id}
      className={`collapsible-section ${isExpanded ? 'collapsible-section--expanded' : ''} ${className}`}
      aria-labelledby={`${id}-heading`}
    >
      <h2 className="collapsible-section__heading" id={`${id}-heading`}>
        <button
          type="button"
          className="collapsible-section__header"
          onClick={() => setIsExpanded((prev) => !prev)}
          aria-expanded={isExpanded}
          aria-controls={`${id}-content`}
        >
          <span className="collapsible-section__icon" aria-hidden="true">
            {icon}
          </span>
          <span className="collapsible-section__title">{title}</span>
          <span className="collapsible-section__chevron" aria-hidden="true" />
          {!isExpanded && <span className="collapsible-section__preview">{previewText}</span>}
        </button>
      </h2>

      {/* inert removes collapsed content from the tab order and accessibility tree */}
      <div id={`${id}-content`} className="collapsible-section__content" inert={!isExpanded}>
        <div className="collapsible-section__clip">
          <div className="collapsible-section__inner">{children}</div>
        </div>
      </div>
    </section>
  );
}
