import Link from "next/link";

import { ButtonLink } from "@/components/ui/button-link";

type SiteHeaderProps = {
  isAdmin?: boolean;
  isSignedIn?: boolean;
};

export function SiteHeader({
  isAdmin = false,
  isSignedIn = false,
}: SiteHeaderProps) {
  return (
    <header className="site-header">
      <div className="site-container site-header__inner">
        <Link className="site-mark" href="/" aria-label="Justin A Jose, home">
          <span aria-hidden="true">JA</span>
        </Link>

        <nav className="site-nav" aria-label="Portfolio sections">
          <a href="#projects">Projects</a>
          <a href="#events">Events</a>
          <a href="#certifications">Certifications</a>
        </nav>

        <nav className="account-nav" aria-label="Account">
          {isSignedIn && isAdmin ? (
            <ButtonLink href="/admin" variant="secondary">
              Dashboard
            </ButtonLink>
          ) : (
            <ButtonLink href="/login" variant="secondary">
              Admin login
            </ButtonLink>
          )}
        </nav>
      </div>
    </header>
  );
}
