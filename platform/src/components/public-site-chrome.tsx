import { PublicNavigation } from "./public-site-navigation";

type PublicSiteHeaderProps = {
  activePath: string;
  includePrinciples?: boolean;
};

export function SkipToContent() {
  return (
    <a
      href="#main-content"
      className="sr-only z-50 rounded-md bg-blue-700 px-4 py-3 font-semibold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:outline-2 focus:outline-offset-4 focus:outline-blue-700"
    >
      Skip to main content
    </a>
  );
}

export function PublicSiteHeader({
  activePath,
  includePrinciples = false,
}: PublicSiteHeaderProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 py-6 md:min-h-24">
      <a href="/" aria-label="TGG HUB home" className="block w-40 shrink-0 sm:w-52">
        <img
          src="/brand/tgg-hub-lockup-light.svg"
          alt="TGG HUB — Independent by design. Connected by purpose."
          className="h-auto w-full"
          width="1200"
          height="360"
        />
      </a>
      <div className="order-3 w-full md:order-none md:w-auto">
        <PublicNavigation activePath={activePath} includePrinciples={includePrinciples} />
      </div>
      <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-blue-600" />
        In development
      </span>
    </header>
  );
}

export function PublicSiteFooter() {
  return (
    <footer className="flex flex-col gap-6 border-t border-slate-200 py-8 sm:flex-row sm:items-center sm:justify-between">
      <a href="/" aria-label="TGG HUB home" className="block w-36">
        <img
          src="/brand/tgg-hub-lockup-light.svg"
          alt="TGG HUB"
          className="h-auto w-full"
          width="1200"
          height="360"
        />
      </a>
      <p className="max-w-md text-xs leading-6 text-slate-500 sm:text-right">
        Independent products. Shared purpose. No forced lock-in.
        <span className="block">Platform preview · Development environment</span>
      </p>
    </footer>
  );
}
