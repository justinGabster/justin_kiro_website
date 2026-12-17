import Link from "next/link";

type SiteFooterProps = {
  ownerName: string;
};

export function SiteFooter({ ownerName }: SiteFooterProps) {
  return (
    <footer className="site-footer">
      <div className="site-container site-footer__inner">
        <div>
          <span className="site-footer__mark" aria-hidden="true">
            JA
          </span>
          <p>{ownerName}</p>
        </div>
        <p className="site-footer__note">
          Learning, building, and sharing from Manila.
        </p>
        <Link href="/styleguide">Style guide</Link>
      </div>
    </footer>
  );
}
