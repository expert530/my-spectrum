/**
 * @file App.tsx
 * @description Main application component for neurodiversity spectrum settings
 *
 * Features:
 * - Interactive sliders for 6 neurodiversity metrics (0-5)
 * - Real-time support recommendations based on metric scores
 * - QR code sharing with URL query parameters
 * - CSV export of current settings
 * - Plaintext view for easy copying
 * - Load settings from shared URL
 *
 * Architecture:
 * - Metrics are maintained in controlled component state
 * - Changes trigger recommendation recalculation
 * - Settings can be shared via QR code/URL
 */

import { useEffect, useState, useRef, useMemo, type ReactElement } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import settingsData from './data/allSettingValues.json';
import MetricSlider from './components/MetricSlider';
import { KEY_METRIC_MAP, generateShareUrl } from './components/ShareModal';
import SupportStrategiesSection from './components/SupportStrategiesSection';
import ResourcesSection from './components/ResourcesSection';
import SectionNav from './components/SectionNav';
import ViewingMode from './components/ViewingMode';
import CollapsibleSection from './components/CollapsibleSection';
import AboutPage from './components/AboutPage';
import { WelcomeStep, RateStep, ReviewStep, STEP_METRICS } from './components/GuidedSteps';
import PrivacyPolicy from './components/PrivacyPolicy';
import TermsOfService from './components/TermsOfService';
import { generateRecommendations } from './lib/recommendations';
import { generateCSVContent, generatePlaintext } from './lib/sharing';
import { parentResources, teacherResources } from './data/resources';
import { DEFAULT_METRIC_SCORE, isValidMetricScore, METRIC_NAMES } from './lib/metrics';
import type { MetricsObject, Recommendations, MetricScore, MetricName } from '@/types';

type View = 'welcome' | 'rate' | 'review' | 'edit' | 'share' | 'about';

/**
 * Parse URL query parameters to extract metrics and name
 * Returns null if no metrics are present in the URL
 */
function parseUrlMetrics(): { metrics: Partial<MetricsObject>; name: string | null } | null {
  const params = new URLSearchParams(window.location.search);
  const metrics: Partial<MetricsObject> = {};
  let hasMetrics = false;

  // Parse each metric from query string
  for (const [key, metricName] of Object.entries(KEY_METRIC_MAP)) {
    const value = params.get(key);
    if (value !== null) {
      const score = parseInt(value, 10);
      if (isValidMetricScore(score)) {
        metrics[metricName] = score as MetricScore;
        hasMetrics = true;
      }
    }
  }

  // Get optional name
  const name = params.get('name');

  if (!hasMetrics) return null;

  return { metrics, name };
}

/**
 * Initialize default metrics with middle value
 * Used for fresh app state
 */
function getInitialMetrics(): MetricsObject {
  const initial: Partial<MetricsObject> = {};
  for (const metricName of METRIC_NAMES) {
    initial[metricName] = DEFAULT_METRIC_SCORE;
  }
  return initial as MetricsObject;
}

/**
 * Root App Component
 *
 * Manages global app state and switches between edit, share, viewing and legal views
 *
 * @returns Rendered application UI
 */
export default function App(): ReactElement {
  /** App initialization state */
  const [isReady, setIsReady] = useState(false);

  /** Whether we're in viewing mode (from shared URL) */
  const [isViewingMode, setIsViewingMode] = useState(false);

  /** Current metric scores (controlled state) */
  const [metrics, setMetrics] = useState<MetricsObject>(getInitialMetrics());

  /** Generated recommendations based on current metrics */
  const [recommendations, setRecommendations] = useState<Recommendations | null>(null);

  /** Plaintext view visibility state */
  const [showPlaintext, setShowPlaintext] = useState(false);

  /** Name input for sharing */
  const [shareName, setShareName] = useState('');

  /** Copy button feedback state */
  const [copied, setCopied] = useState(false);

  /** Whether share section bump animation has played */
  const [hasAnimatedShare, setHasAnimatedShare] = useState(false);

  /** Current view in the guided journey ('edit' = every metric on one page) */
  const [currentView, setCurrentView] = useState<View>('welcome');

  /** Index of the metric being rated in the 'rate' view */
  const [stepIndex, setStepIndex] = useState(0);

  /** Current legal page to show (null = main app) */
  const [legalPage, setLegalPage] = useState<'privacy' | 'terms' | null>(null);

  /** Ref for share section to observe intersection */
  const shareSectionRef = useRef<HTMLElement>(null);

  /** Skips the first render so initial page load keeps native focus behaviour */
  const hasMountedRef = useRef(false);

  /** True when the user chose the single-page editor, so Back returns there */
  const cameFromEditAllRef = useRef(false);

  /** Name from shared URL (if present) */
  const [sharedName, setSharedName] = useState<string | null>(null);

  /** Generate shareable URL based on current metrics and name */
  const shareUrl = useMemo(() => {
    return generateShareUrl(metrics, shareName);
  }, [metrics, shareName]);

  /**
   * Initialize on mount: load shared settings from URL query parameters, if present
   */
  useEffect(() => {
    async function initializeApp(): Promise<void> {
      try {
        // Check for shared metrics in URL
        const urlData = parseUrlMetrics();
        if (urlData) {
          // Merge URL metrics with defaults (URL takes precedence)
          setMetrics((prev) => ({
            ...prev,
            ...urlData.metrics,
          }));
          if (urlData.name) {
            setSharedName(urlData.name);
          }
          // Set viewing mode when loading from shared URL
          setIsViewingMode(true);
          // Clean URL after loading (optional - keeps URL clean)
          window.history.replaceState({}, '', window.location.pathname);
        }

        setIsReady(true);
      } catch (error) {
        console.error('Failed to initialize app:', error);
        // Still mark as ready to allow offline use
        setIsReady(true);
      }
    }

    initializeApp();
  }, []);

  /**
   * Intersection Observer for share section bump animation
   * Triggers once when 80% of section is visible
   */
  useEffect(() => {
    if (!shareSectionRef.current || hasAnimatedShare || currentView !== 'share') return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !hasAnimatedShare) {
            setHasAnimatedShare(true);
            observer.disconnect();
          }
        });
      },
      { threshold: 0.8 }
    );

    observer.observe(shareSectionRef.current);

    return () => observer.disconnect();
  }, [hasAnimatedShare, currentView]);

  /**
   * Recalculate recommendations whenever metrics change
   * This keeps the support suggestions in sync with current state
   */
  // Announce view changes: update the document title and move focus to <main> (WCAG 2.4.2, 3.2.x)
  useEffect(() => {
    const titles = {
      privacy: 'Privacy Policy',
      terms: 'Terms of Service',
    } as const;
    const pageTitle = legalPage
      ? titles[legalPage]
      : isViewingMode
        ? 'Shared profile'
        : currentView === 'share'
          ? 'Share your profile'
          : currentView === 'rate'
            ? `Step ${stepIndex + 1} of ${STEP_METRICS.length}: ${STEP_METRICS[stepIndex] ?? ''}`
            : currentView === 'review'
              ? 'Review your profile'
              : currentView === 'about'
                ? 'About this tool'
                : null;
    document.title = pageTitle ? `${pageTitle} – My Spectrum` : 'My Spectrum';

    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    const target = currentView === 'rate' ? 'step-heading' : 'main-content';
    document.getElementById(target)?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [currentView, legalPage, isViewingMode, stepIndex]);

  useEffect(() => {
    setRecommendations(generateRecommendations(metrics));
  }, [metrics]);

  /**
   * Handle metric value change
   *
   * @param metricName - Name of the metric being changed
   * @param newScore - New score value (0-5)
   */
  function handleMetricChange(metricName: MetricName, newScore: MetricScore): void {
    // Update state
    setMetrics((prev) => ({
      ...prev,
      [metricName]: newScore,
    }));
  }

  /**
   * Dismiss the shared name banner
   */
  function handleDismissSharedName(): void {
    setSharedName(null);
  }

  /**
   * Reset all metrics to default
   */
  function handleResetAll(): void {
    const resetMetrics: Partial<MetricsObject> = {};
    for (const metricName of METRIC_NAMES) {
      resetMetrics[metricName] = DEFAULT_METRIC_SCORE;
    }
    setMetrics(resetMetrics as MetricsObject);
  }

  /**
   * Switch from viewing mode to editing mode
   * Resets metrics and clears shared name
   */
  function handleSwitchToEditor(): void {
    setIsViewingMode(false);
    setSharedName(null);
    // Reset to default metrics for a fresh start
    setMetrics(getInitialMetrics());
    setCurrentView('welcome');
    setStepIndex(0);
  }

  /** Where the Back button on the share page returns to */
  const shareBackView: View = cameFromEditAllRef.current ? 'edit' : 'review';

  /**
   * Export comprehensive CSV with metrics, recommendations, and resources
   * Uses the shared generateCSVContent utility for consistency
   */
  async function handleDownloadCSV(): Promise<void> {
    const csvContent = generateCSVContent(
      metrics,
      settingsData as Record<string, { score: number; description: string }[]>,
      recommendations,
      parentResources,
      teacherResources
    );

    // Create and download blob
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = `my-spectrum-settings-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();

    // Cleanup
    URL.revokeObjectURL(url);
  }

  /**
   * Copy shareable URL to clipboard
   */
  async function handleCopyUrl(): Promise<void> {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 4000);
    } catch (error) {
      console.error('Failed to copy URL:', error);
    }
  }

  // Show loading state while initializing
  if (!isReady) {
    return (
      <div className="container" role="status">
        Loading app…
      </div>
    );
  }

  // Render viewing mode for shared profiles
  if (isViewingMode) {
    return (
      <ViewingMode metrics={metrics} profileName={sharedName} onCreateOwn={handleSwitchToEditor} />
    );
  }

  // Render legal pages
  if (legalPage === 'privacy') {
    return (
      <div className="container">
        <a
          href="#main-content"
          className="skip-link"
          onClick={() => document.getElementById('main-content')?.focus()}
        >
          Skip to main content
        </a>
        <main id="main-content" tabIndex={-1}>
          <PrivacyPolicy onBack={() => setLegalPage(null)} />
        </main>
      </div>
    );
  }

  if (legalPage === 'terms') {
    return (
      <div className="container">
        <a
          href="#main-content"
          className="skip-link"
          onClick={() => document.getElementById('main-content')?.focus()}
        >
          Skip to main content
        </a>
        <main id="main-content" tabIndex={-1}>
          <TermsOfService onBack={() => setLegalPage(null)} />
        </main>
      </div>
    );
  }

  // Render main editing application
  return (
    <div className="container">
      <a
        href="#main-content"
        className="skip-link"
        onClick={() => document.getElementById('main-content')?.focus()}
      >
        Skip to main content
      </a>

      {/* Section Navigation - minimal mode on share view */}
      {currentView === 'share' && <SectionNav minimal />}

      <header className="app-header">
        <h1 className="app-title">My Spectrum</h1>
        <p className="app-tagline">Understand your neurodiversity profile</p>
      </header>

      <main id="main-content" tabIndex={-1}>
        {currentView === 'welcome' && (
          <WelcomeStep
            onStart={() => {
              cameFromEditAllRef.current = false;
              setStepIndex(0);
              setCurrentView('rate');
            }}
            onEditAll={() => {
              cameFromEditAllRef.current = true;
              setCurrentView('edit');
            }}
          />
        )}

        {currentView === 'rate' && (
          <RateStep
            index={stepIndex}
            metrics={metrics}
            onChange={handleMetricChange}
            onBack={() =>
              stepIndex === 0 ? setCurrentView('welcome') : setStepIndex(stepIndex - 1)
            }
            onNext={() =>
              stepIndex >= STEP_METRICS.length - 1
                ? setCurrentView('review')
                : setStepIndex(stepIndex + 1)
            }
          />
        )}

        {currentView === 'review' && (
          <ReviewStep
            metrics={metrics}
            onEdit={(i) => {
              setStepIndex(i);
              setCurrentView('rate');
            }}
            onBack={() => {
              setStepIndex(STEP_METRICS.length - 1);
              setCurrentView('rate');
            }}
            onShare={() => setCurrentView('share')}
          />
        )}

        {currentView === 'about' && <AboutPage onBack={() => setCurrentView('welcome')} />}

        {/* Edit View - every metric on one page (optional) */}
        {currentView === 'edit' && (
          <>
            {/* Shared Settings Banner - shown when loading from shared URL */}
            {sharedName && (
              <div className="shared-banner" role="status">
                <span>
                  <span aria-hidden="true">📱</span> Viewing{' '}
                  <strong>{sharedName.slice(0, 50).replace(/[<>]/g, '')}'s</strong> settings
                </span>
                <button
                  onClick={handleDismissSharedName}
                  className="dismiss-btn"
                  aria-label="Dismiss banner"
                  type="button"
                >
                  <span aria-hidden="true">✕</span>
                </button>
              </div>
            )}

            <div className="intro-section">
              <h2 className="intro-tagline">Understand Your Neurodiversity Profile</h2>
              <p className="intro-description">
                This tool helps you explore neurodiversity across six key dimensions: Focus, Social
                Interaction, Sensory Sensitivity, Motor Skills, Routine Preference, and Emotional
                Regulation. Adjust each metric from 0-5 to receive personalized, evidence-based
                support strategies tailored to your unique profile. Whether you're a parent,
                teacher, caregiver, or individual on your own journey, these insights can help
                create more supportive environments.
              </p>
            </div>

            {/* Metrics Grid */}
            <section id="metrics" aria-labelledby="metrics-heading">
              <div className="metrics-header">
                <h2 id="metrics-heading">
                  <span aria-hidden="true">🎚️</span> My Profile
                </h2>
                <button onClick={handleResetAll} className="btn btn-small reset-btn" type="button">
                  <span aria-hidden="true">↺</span> Reset All
                </button>
              </div>
              <div className="grid">
                {Object.keys(settingsData).map((metricName) => {
                  // Use index access to avoid TypeScript key matching issues
                  const metricValues = (settingsData as Record<string, unknown[]>)[metricName] as {
                    score: number;
                    description: string;
                  }[];
                  return (
                    <MetricSlider
                      key={metricName}
                      category={metricName}
                      values={metricValues}
                      value={metrics[metricName as MetricName]}
                      onChange={(newScore) =>
                        handleMetricChange(metricName as MetricName, newScore)
                      }
                    />
                  );
                })}
              </div>
            </section>

            {/* Ready to Share Prompt - clickable to switch to share view */}
            <button
              className={`share-prompt share-prompt--clickable ${hasAnimatedShare ? 'share-prompt--bumped' : ''}`}
              onClick={() => {
                setCurrentView('share');
                // Use setTimeout to ensure scroll happens after view change
                setTimeout(() => window.scrollTo(0, 0), 0);
              }}
            >
              <span className="share-prompt__icon" aria-hidden="true">
                ✨
              </span>
              <p className="share-prompt__text">Ready to share your profile?</p>
              <span className="share-prompt__arrow" aria-hidden="true">
                →
              </span>
            </button>
          </>
        )}

        {/* Share View - Full share page with back button */}
        {currentView === 'share' && (
          <>
            {/* Back to Edit Button */}
            <button className="back-to-edit-btn" onClick={() => setCurrentView(shareBackView)}>
              <span className="back-to-edit-btn__arrow" aria-hidden="true">
                ←
              </span>
              <span className="back-to-edit-btn__text">Back</span>
            </button>

            {/* Sharing Section - Redesigned */}
            <section
              id="sharing"
              ref={shareSectionRef}
              className="sharing-section"
              aria-labelledby="sharing-heading"
            >
              <h2 id="sharing-heading">
                <span aria-hidden="true">📤</span> Share Your Profile
              </h2>
              <p className="section-description">
                Share your neurodiversity profile with teachers, therapists, family members, or
                anyone who supports you.
              </p>

              {/* Main Share Card */}
              <div className="share-card">
                {/* Name Input */}
                <div className="share-name-input">
                  <label htmlFor="share-name">Name (optional)</label>
                  <input
                    id="share-name"
                    type="text"
                    value={shareName}
                    onChange={(e) => setShareName(e.target.value)}
                    placeholder="Enter a name to personalize..."
                    maxLength={50}
                    autoComplete="off"
                  />
                </div>

                {/* Share Content - Combined view */}
                <div className="share-content">
                  <p className="share-content__description">
                    Share your profile via link or QR code. Anyone with access can view your
                    settings.
                  </p>

                  {/* QR Code */}
                  <div className="qr-code-container">
                    <QRCodeSVG
                      title="QR code that opens your shared profile"
                      value={shareUrl}
                      size={160}
                      level="M"
                      includeMargin={true}
                      bgColor="#ffffff"
                      fgColor="#1f2937"
                    />
                    {shareName && <p className="qr-name-label">{shareName}'s Spectrum Settings</p>}
                  </div>

                  {/* Action Buttons */}
                  <div className="share-url-container">
                    <button onClick={handleCopyUrl} className="btn copy-btn" type="button">
                      <span aria-hidden="true">{copied ? '✓' : '📋'}</span>{' '}
                      {copied ? 'Copied!' : 'Copy Link'}
                    </button>
                    <span className="visually-hidden" role="status">
                      {copied ? 'Link copied to clipboard' : ''}
                    </span>
                    <a
                      href={shareUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn preview-btn"
                    >
                      <span aria-hidden="true">👁️</span> Preview{' '}
                      <span className="new-tab-hint">(opens in new tab)</span>
                    </a>
                  </div>
                </div>

                <p className="share-privacy-note">
                  <span aria-hidden="true">🔒</span> The link contains only your metric scores
                  {shareName ? ' and name' : ''}. No personal data is stored on any server.
                </p>
              </div>

              {/* Secondary Options */}
              <details className="more-share">
                <summary>More ways to share</summary>
                <div className="secondary-options">
                  <button
                    onClick={handleDownloadCSV}
                    className="secondary-options__link"
                    type="button"
                  >
                    <span aria-hidden="true">📥</span> Download CSV Report
                  </button>
                  <button
                    onClick={() => setShowPlaintext(!showPlaintext)}
                    className="secondary-options__link"
                    type="button"
                    aria-expanded={showPlaintext}
                    aria-controls="plaintext-section"
                  >
                    <span aria-hidden="true">📋</span> {showPlaintext ? 'Hide' : 'View'} as Plain
                    Text
                  </button>
                </div>

                {/* Plaintext view for easy copying */}
                {showPlaintext && (
                  <div className="plaintext-section" id="plaintext-section">
                    <h3 id="plaintext-heading" className="plaintext-heading">
                      Select and copy this text
                    </h3>
                    {/* Focusable so keyboard users can scroll the overflowing text (WCAG 2.1.1) */}
                    {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
                    <pre className="plaintext" tabIndex={0} aria-labelledby="plaintext-heading">
                      {generatePlaintext(
                        metrics,
                        settingsData as Record<string, { score: number; description: string }[]>
                      )}
                    </pre>
                  </div>
                )}
              </details>
            </section>

            {/* Support Strategies Section - Collapsible */}
            <CollapsibleSection
              id="strategies"
              icon="💡"
              title="What Helps"
              previewText="Evidence-based strategies that update as you adjust your profile settings"
              defaultExpanded={false}
              className="strategies-collapsible"
            >
              <SupportStrategiesSection recommendations={recommendations} metrics={metrics} />
            </CollapsibleSection>

            {/* Resources Section - Collapsible */}
            <CollapsibleSection
              id="resources"
              icon="📚"
              title="Learn More"
              previewText="Trusted resources and guides for parents, caregivers, and educators"
              defaultExpanded={false}
              className="resources-collapsible"
            >
              <ResourcesSection />
            </CollapsibleSection>
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="app-footer">
        <p>
          <strong>
            <span aria-hidden="true">💚</span> Your privacy matters:
          </strong>{' '}
          All data stays on your device. Nothing is sent to any server.
        </p>
        <div className="footer-meta">
          <span className="footer-version">v1.0.1</span>
          <span className="footer-divider">•</span>
          <span className="footer-updated">Last updated: February 2026</span>
          <span className="footer-divider">•</span>
          <a
            href="https://github.com/expert530/my-spectrum"
            className="footer-github"
            target="_blank"
            rel="noopener noreferrer"
          >
            View Source<span className="visually-hidden"> (opens in new tab)</span>
          </a>
        </div>
        <div className="footer-legal">
          <button
            type="button"
            className="footer-legal-link"
            onClick={() => setLegalPage('privacy')}
          >
            Privacy Policy
          </button>
          <span className="footer-divider">•</span>
          <button type="button" className="footer-legal-link" onClick={() => setLegalPage('terms')}>
            Terms of Service
          </button>
          <span className="footer-divider">•</span>
          <button
            type="button"
            className="footer-legal-link"
            onClick={() => setCurrentView('about')}
          >
            About &amp; contact
          </button>
        </div>
      </footer>
    </div>
  );
}
