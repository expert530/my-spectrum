/**
 * @file components/AboutPage.tsx
 * @description About, support and contact page (kept out of the main journey)
 */

import type { ReactElement } from 'react';

interface AboutPageProps {
  onBack: () => void;
}

export default function AboutPage({ onBack }: AboutPageProps): ReactElement {
  return (
    <section className="journey-card journey-card--wide" aria-labelledby="about-heading">
      <button type="button" className="link-btn" onClick={onBack}>
        <span aria-hidden="true">←</span> Back
      </button>
      <h2 id="about-heading" className="journey-title">
        About this tool
      </h2>
      <div className="about-content">
        <div className="about-story">
          <h3>Why I Built This</h3>
          <p>
            As a parent of a neurodivergent child, I found it challenging to communicate my child's
            unique needs to teachers, therapists, and family members. This tool was born from that
            experience – a simple way to visualise and share a neurodiversity profile without
            lengthy explanations.
          </p>
          <p>
            Full transparency: this project was largely "vibe coded" with AI assistance. That said,
            I work in the software industry, so while the approach was experimental, I've kept an
            eye on code quality and best practices along the way.
          </p>
          <p>
            My Spectrum is <strong>completely free</strong>, <strong>open source</strong>, and{' '}
            <strong>privacy-first</strong>. No accounts, no tracking, no data collection. Your
            information never leaves your device.
          </p>
        </div>

        <div className="about-support">
          <h3>Support This Project</h3>
          <p>
            If you find this tool helpful, consider supporting its development. Your contribution
            helps keep it free and continuously improving.
          </p>
          <div className="support-buttons">
            <a
              href="https://ko-fi.com/myspectrumsettings"
              target="_blank"
              rel="noopener noreferrer"
              className="btn support-btn kofi-btn"
            >
              <span aria-hidden="true">☕</span> Buy me a coffee{}
              <span className="visually-hidden">(opens in new tab)</span>
            </a>
          </div>
        </div>

        <div className="about-connect">
          <h3>Get In Touch</h3>
          <p>Have feedback, suggestions, or just want to say hello? I'd love to hear from you.</p>
          <form className="contact-form" action="https://api.web3forms.com/submit" method="POST">
            <input type="hidden" name="access_key" value="06242b3b-30ed-4a0a-90dc-88e138e594b4" />
            <input type="hidden" name="subject" value="My Spectrum - Contact Form" />
            <input type="hidden" name="from_name" value="My Spectrum Contact" />
            {/* Honeypot field for spam protection */}
            <input type="checkbox" name="botcheck" style={{ display: 'none' }} />
            <div className="form-group">
              <label htmlFor="contact-name">Your Name</label>
              <input
                type="text"
                id="contact-name"
                name="name"
                autoComplete="name"
                placeholder="Name (optional)"
              />
            </div>
            <div className="form-group">
              <label htmlFor="contact-email">Your Email</label>
              <input
                type="email"
                id="contact-email"
                name="email"
                autoComplete="email"
                placeholder="Email (optional)"
              />
            </div>
            <div className="form-group">
              <label htmlFor="contact-message">
                Message{' '}
                <span className="required" aria-hidden="true">
                  *
                </span>
                <span className="visually-hidden">(required)</span>
              </label>
              <textarea
                id="contact-message"
                name="message"
                placeholder="Your message..."
                rows={4}
                required
                aria-required="true"
              />
            </div>
            <button type="submit" className="btn action-btn">
              Send Message
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
