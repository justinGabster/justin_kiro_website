import type { Metadata } from "next";

import { PortfolioSection } from "@/components/site/portfolio-section";
import type { PortfolioEntry } from "@/components/site/portfolio-section";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { ButtonLink } from "@/components/ui/button-link";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/database.types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: "Justin A Jose | AI & ML Portfolio" },
  description:
    "Projects, events, and certifications from Justin A Jose, an AI and machine learning student at PUP Manila.",
  openGraph: {
    title: "Justin A Jose | AI & ML Portfolio",
    description:
      "Projects, events, and certifications from an AI and machine learning student at PUP Manila.",
    type: "website",
  },
};

type EntryRow = Pick<
  Tables<"entries">,
  "caption" | "created_at" | "id" | "image_url" | "section" | "sort_order"
>;

type SettingRow = Pick<Tables<"site_settings">, "key" | "value">;

const fallbackSettings = {
  ownerName: "Justin A Jose",
  shortDescription: "3rd Year PUP-Manila Student Specializing in AI and ML",
};

function presentEntry(entry: EntryRow): PortfolioEntry {
  return {
    caption: entry.caption,
    id: entry.id,
    imageUrl: entry.image_url,
  };
}

async function getPortfolioData() {
  const supabase = await createClient();

  const [settingsResult, entriesResult, authResult] = await Promise.all([
    supabase.from("site_settings").select("key,value"),
    supabase
      .from("entries")
      .select("id,section,image_url,caption,sort_order,created_at")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false }),
    supabase.auth.getUser(),
  ]);

  const settingRows = (settingsResult.data ?? []) as SettingRow[];
  const settingMap = new Map(settingRows.map((setting) => [setting.key, setting.value]));
  const entryRows = (entriesResult.data ?? []) as EntryRow[];
  const user = authResult.data.user;

  let isAdmin = false;

  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    isAdmin = profile?.role === "admin";
  }

  return {
    ownerName: settingMap.get("owner_name") ?? fallbackSettings.ownerName,
    shortDescription:
      settingMap.get("short_description") ?? fallbackSettings.shortDescription,
    isAdmin,
    isSignedIn: Boolean(user),
    projects: entryRows.filter((entry) => entry.section === "project").map(presentEntry),
    events: entryRows.filter((entry) => entry.section === "event").map(presentEntry),
    certifications: entryRows
      .filter((entry) => entry.section === "certification")
      .map(presentEntry),
  };
}

export default async function Home() {
  const portfolio = await getPortfolioData();
  const highlightCount =
    portfolio.projects.length + portfolio.events.length + portfolio.certifications.length;

  return (
    <div className="site-shell">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>

      <SiteHeader
        isAdmin={portfolio.isAdmin}
        isSignedIn={portfolio.isSignedIn}
      />

      <main id="main-content">
        <section className="hero site-container" aria-labelledby="hero-title">
          <div className="hero__content">
            <h1 id="hero-title">{portfolio.ownerName}</h1>
            <p className="hero__description">{portfolio.shortDescription}</p>
            <p className="hero__intro">
              I turn ideas into thoughtful digital experiences, with a growing
              focus on intelligent systems and practical machine learning.
            </p>
            <div className="hero__actions">
              <ButtonLink href="#projects">
                Explore my work <span aria-hidden="true">?</span>
              </ButtonLink>
              <ButtonLink href="#certifications" variant="secondary">
                View credentials
              </ButtonLink>
            </div>

            <dl className="hero__stats" aria-label="Portfolio overview">
              <div>
                <dt>{highlightCount.toString().padStart(2, "0")}</dt>
                <dd>Published highlights</dd>
              </div>
              <div>
                <dt>03</dt>
                <dd>Curated collections</dd>
              </div>
              <div>
                <dt>ML</dt>
                <dd>Current focus</dd>
              </div>
            </dl>
          </div>

          <div className="hero-art" aria-hidden="true">
            <div className="hero-art__halo" />
            <div className="hero-art__card glass-panel">
              <div className="hero-art__topline">
                <span>Manila, PH</span>
                <span className="status-dot" />
              </div>
              <span className="hero-art__monogram">JA</span>
              <div className="hero-art__rule" />
              <div className="hero-art__tags">
                <span>AI</span>
                <span>ML</span>
                <span>Web</span>
              </div>
            </div>
            <div className="hero-art__chip glass-panel">Building what&apos;s next</div>
          </div>
        </section>

        <div className="section-stack">
          <PortfolioSection
            description="Selected builds where curiosity becomes a useful, tangible product."
            emptyMessage="The project showcase is being prepared."
            entries={portfolio.projects}
            eyebrow="01 / Selected work"
            id="projects"
            title="Projects"
          />
          <PortfolioSection
            description="Communities, workshops, and moments that shaped the journey."
            emptyMessage="Event highlights are being gathered."
            entries={portfolio.events}
            eyebrow="02 / Beyond the classroom"
            id="events"
            title="Events"
          />
          <PortfolioSection
            description="Milestones that reflect continued learning in technology and beyond."
            emptyMessage="Certification highlights are being prepared."
            entries={portfolio.certifications}
            eyebrow="03 / Continuous learning"
            id="certifications"
            title="Certifications"
          />
        </div>
      </main>

      <SiteFooter ownerName={portfolio.ownerName} />
    </div>
  );
}
