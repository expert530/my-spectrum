/**
 * @file components/GuidedSteps.tsx
 * @description Calm, one-thing-at-a-time journey: Welcome → Rate (one metric per screen) → Review
 */

import type { ReactElement } from 'react';
import settingsData from '../data/allSettingValues.json';
import MetricSlider from './MetricSlider';
import ProfileCard from './ProfileCard';
import type { MetricName, MetricScore, MetricsObject } from '@/types';

type LevelValues = { score: number; description: string }[];

/** Metric names in display order (also the order of the rating steps) */
export const STEP_METRICS = Object.keys(settingsData) as MetricName[];

interface WelcomeStepProps {
  onStart: () => void;
  onEditAll: () => void;
}

export function WelcomeStep({ onStart, onEditAll }: WelcomeStepProps): ReactElement {
  return (
    <section className="journey-card" aria-labelledby="welcome-heading">
      <h2 id="welcome-heading" className="journey-title">
        Explain what helps you, in a few taps
      </h2>
      <p className="journey-lead">
        Answer {STEP_METRICS.length} short questions about how things feel for you or the person you
        support. You can then share a simple profile with teachers, family or carers.
      </p>
      <p className="journey-note">
        <span aria-hidden="true">🔒</span> Nothing is saved or sent anywhere unless you choose to
        share a link.
      </p>
      <div className="journey-actions">
        <button type="button" className="btn journey-primary" onClick={onStart}>
          Start <span aria-hidden="true">→</span>
        </button>
      </div>
      <p className="journey-alt">
        <button type="button" className="link-btn" onClick={onEditAll}>
          Prefer to see everything on one page?
        </button>
      </p>
    </section>
  );
}

interface RateStepProps {
  index: number;
  metrics: MetricsObject;
  onChange: (name: MetricName, score: MetricScore) => void;
  onBack: () => void;
  onNext: () => void;
}

export function RateStep({
  index,
  metrics,
  onChange,
  onBack,
  onNext,
}: RateStepProps): ReactElement {
  const name = STEP_METRICS[index];
  if (!name) return <></>;
  const total = STEP_METRICS.length;
  const isLast = index === total - 1;
  const values = (settingsData as Record<string, LevelValues>)[name] ?? [];

  return (
    <section className="journey-card" aria-labelledby="step-heading">
      <h2 className="journey-progress-text" id="step-heading" tabIndex={-1}>
        Step {index + 1} of {total}
      </h2>
      <div className="journey-progress" aria-hidden="true">
        <div
          className="journey-progress__fill"
          style={{ width: `${((index + 1) / total) * 100}%` }}
        />
      </div>
      <p className="journey-lead">Choose the level that fits best. You can change it later.</p>
      <MetricSlider
        key={name}
        category={name}
        values={values}
        value={metrics[name]}
        onChange={(score) => onChange(name, score)}
      />
      <div className="journey-actions journey-actions--split">
        <button type="button" className="btn btn-secondary" onClick={onBack}>
          <span aria-hidden="true">←</span> Back
        </button>
        <button type="button" className="btn journey-primary" onClick={onNext}>
          {isLast ? 'Review' : 'Next'} <span aria-hidden="true">→</span>
        </button>
      </div>
    </section>
  );
}

interface ReviewStepProps {
  metrics: MetricsObject;
  onEdit: (index: number) => void;
  onBack: () => void;
  onShare: () => void;
}

export function ReviewStep({ metrics, onEdit, onBack, onShare }: ReviewStepProps): ReactElement {
  return (
    <section className="journey-card journey-card--wide" aria-labelledby="review-heading">
      <h2 id="review-heading" className="journey-title">
        Does this look right?
      </h2>
      <ul className="review-list">
        {STEP_METRICS.map((name, i) => {
          const score = metrics[name];
          const values = (settingsData as Record<string, LevelValues>)[name];
          return (
            <li key={name} className="review-item">
              <ProfileCard
                name={name}
                score={score}
                description={values?.[score]?.description ?? ''}
              />
              <button type="button" className="link-btn" onClick={() => onEdit(i)}>
                Change <span className="visually-hidden">{name}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="journey-actions journey-actions--split">
        <button type="button" className="btn btn-secondary" onClick={onBack}>
          <span aria-hidden="true">←</span> Back
        </button>
        <button type="button" className="btn journey-primary" onClick={onShare}>
          Share profile <span aria-hidden="true">→</span>
        </button>
      </div>
    </section>
  );
}
