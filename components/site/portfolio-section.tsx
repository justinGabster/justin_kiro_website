import Image from "next/image";

import { SectionHeading } from "@/components/ui/section-heading";

export type PortfolioEntry = {
  caption: string;
  id: string;
  imageUrl: string;
};

type PortfolioSectionProps = {
  description: string;
  emptyMessage: string;
  entries: PortfolioEntry[];
  eyebrow: string;
  id: "projects" | "events" | "certifications";
  title: string;
};

export function PortfolioSection({
  description,
  emptyMessage,
  entries,
  eyebrow,
  id,
  title,
}: PortfolioSectionProps) {
  return (
    <section className="portfolio-section site-container" id={id}>
      <SectionHeading eyebrow={eyebrow} title={title} description={description} />

      {entries.length > 0 ? (
        <div className="portfolio-grid">
          {entries.map((entry) => (
            <figure className="portfolio-card glass-panel" key={entry.id}>
              <div className="portfolio-card__media">
                <Image
                  alt={entry.caption}
                  fill
                  sizes="(min-width: 1080px) 33vw, (min-width: 700px) 50vw, 100vw"
                  src={entry.imageUrl}
                />
              </div>
              <figcaption>{entry.caption}</figcaption>
            </figure>
          ))}
        </div>
      ) : (
        <div className="empty-state glass-panel" role="status">
          <span className="empty-state__spark" aria-hidden="true">
            ✦
          </span>
          <p>{emptyMessage}</p>
          <span>New work will appear here soon.</span>
        </div>
      )}
    </section>
  );
}
