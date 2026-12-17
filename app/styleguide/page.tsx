import type { Metadata } from "next";
import Link from "next/link";

import { ButtonLink } from "@/components/ui/button-link";
import { GlassPanel } from "@/components/ui/glass-panel";
import { SectionHeading } from "@/components/ui/section-heading";

export const metadata: Metadata = {
  title: "Style Guide",
  description: "The visual language and reusable interface patterns of the portfolio.",
};

const colors = [
  { name: "Black", token: "--bg-black", value: "#07050C" },
  { name: "Surface", token: "--bg-surface", value: "#110C1D" },
  { name: "Violet 500", token: "--violet-500", value: "#8B5CF6" },
  { name: "Violet 400", token: "--violet-400", value: "#A78BFA" },
  { name: "Violet 700", token: "--violet-700", value: "#5B21B6" },
  { name: "Primary text", token: "--text-primary", value: "#F5F3FF" },
  { name: "Muted text", token: "--text-muted", value: "#B8B0D0" },
  { name: "Danger", token: "--danger", value: "#F43F5E" },
];

export default function StyleGuidePage() {
  return (
    <div className="styleguide-page">
      <header className="styleguide-header glass-panel">
        <Link className="site-mark" href="/" aria-label="Back to portfolio home">
          <span aria-hidden="true">JA</span>
        </Link>
        <div>
          <p>Portfolio system / v1.0</p>
          <strong>Liquid Violet</strong>
        </div>
        <ButtonLink href="/" variant="secondary">
          Back to portfolio
        </ButtonLink>
      </header>

      <main className="styleguide-main">
        <section className="styleguide-hero">
          <p className="section-heading__eyebrow">Design direction</p>
          <h1>Clarity, depth, and a little electricity.</h1>
          <p>
            A compact visual system built around deep black surfaces, luminous
            violet accents, and glass that keeps content legible.
          </p>
        </section>

        <section className="styleguide-section" aria-labelledby="colors-title">
          <div className="styleguide-section__intro">
            <span>01</span>
            <SectionHeading
              eyebrow="Foundation"
              title="Color palette"
              description="Violet carries interaction and energy. Near-black surfaces keep the interface calm."
            />
          </div>
          <div className="swatch-grid" id="colors-title">
            {colors.map((color) => (
              <GlassPanel className="swatch" key={color.token}>
                <span
                  className="swatch__color"
                  style={{ backgroundColor: `var(${color.token})` }}
                />
                <strong>{color.name}</strong>
                <code>{color.token}</code>
                <span>{color.value}</span>
              </GlassPanel>
            ))}
          </div>
        </section>

        <section className="styleguide-section" aria-labelledby="type-title">
          <div className="styleguide-section__intro">
            <span>02</span>
            <SectionHeading
              eyebrow="Editorial rhythm"
              title="Typography"
              description="A system-first sans serif stack keeps every page fast and familiar."
            />
          </div>
          <GlassPanel className="type-specimen" id="type-title">
            <div>
              <span>Display / 72</span>
              <p className="type-specimen__display">Build with intent.</p>
            </div>
            <div>
              <span>Heading / 40</span>
              <p className="type-specimen__heading">Ideas made tangible.</p>
            </div>
            <div>
              <span>Body / 17</span>
              <p className="type-specimen__body">
                Thoughtful products begin with a clear problem, careful
                decisions, and enough curiosity to keep asking better questions.
              </p>
            </div>
            <div>
              <span>Label / 12</span>
              <p className="type-specimen__label">SELECTED WORK / 2026</p>
            </div>
          </GlassPanel>
        </section>

        <section className="styleguide-section" aria-labelledby="actions-title">
          <div className="styleguide-section__intro">
            <span>03</span>
            <SectionHeading
              eyebrow="Interaction"
              title="Actions & inputs"
              description="Every control uses a large target, visible focus ring, and direct language."
            />
          </div>
          <div className="styleguide-two-column" id="actions-title">
            <GlassPanel className="component-demo">
              <p className="component-demo__label">Buttons</p>
              <div className="component-demo__row">
                <ButtonLink href="#actions-title">Primary action</ButtonLink>
                <ButtonLink href="#actions-title" variant="secondary">
                  Secondary
                </ButtonLink>
                <ButtonLink href="#actions-title" variant="quiet">
                  Quiet action
                </ButtonLink>
              </div>
            </GlassPanel>
            <GlassPanel className="component-demo">
              <p className="component-demo__label">Form controls</p>
              <label className="field-label" htmlFor="styleguide-email">
                Email address
              </label>
              <input
                className="text-input"
                id="styleguide-email"
                placeholder="hello@example.com"
                type="email"
              />
              <p className="field-help">We will never publish your email.</p>
            </GlassPanel>
          </div>
        </section>

        <section className="styleguide-section" aria-labelledby="surfaces-title">
          <div className="styleguide-section__intro">
            <span>04</span>
            <SectionHeading
              eyebrow="Composition"
              title="Glass surfaces"
              description="A solid dark fallback becomes translucent only when the browser supports backdrop filters."
            />
          </div>
          <div className="surface-stage" id="surfaces-title">
            <div className="surface-stage__orb" aria-hidden="true" />
            <GlassPanel className="surface-card surface-card--primary">
              <span className="status-pill">
                <i aria-hidden="true" /> Available for ideas
              </span>
              <h3>Primary glass panel</h3>
              <p>
                Use for content that needs emphasis and a clear boundary from
                the page background.
              </p>
            </GlassPanel>
            <GlassPanel className="surface-card surface-card--secondary">
              <span className="component-demo__label">Nested detail</span>
              <strong>20px blur</strong>
              <span>1px highlight</span>
            </GlassPanel>
          </div>
        </section>

        <section className="styleguide-section styleguide-section--last">
          <div className="styleguide-section__intro">
            <span>05</span>
            <SectionHeading
              eyebrow="Usage notes"
              title="Accessibility"
              description="The visual effect never takes priority over readable content or predictable interaction."
            />
          </div>
          <div className="principle-grid">
            {[
              ["4.5:1", "Minimum text contrast"],
              ["44px", "Minimum control target"],
              ["2px", "Keyboard focus ring"],
              ["0ms", "Motion when reduced"],
            ].map(([value, label]) => (
              <GlassPanel className="principle" key={label}>
                <strong>{value}</strong>
                <span>{label}</span>
              </GlassPanel>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
