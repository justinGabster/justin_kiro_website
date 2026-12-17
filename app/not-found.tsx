import Link from "next/link";

export default function NotFound() {
  return (
    <main className="not-found-page">
      <div className="not-found-card glass-panel">
        <p className="not-found-card__code" aria-hidden="true">
          404
        </p>
        <p className="section-heading__eyebrow">Lost in the glass</p>
        <h1>That page isn&apos;t here.</h1>
        <p>
          The address may have changed, or the page may never have existed.
          The portfolio is still right where you left it.
        </p>
        <Link className="button-link button-link--primary" href="/">
          Return home <span aria-hidden="true">↗</span>
        </Link>
      </div>
    </main>
  );
}
