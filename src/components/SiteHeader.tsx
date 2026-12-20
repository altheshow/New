import Link from "next/link";
import { HOUSE_NAME, HOUSE_TAGLINE } from "@/lib/site";

export default function SiteHeader() {
  return (
    <header className="site-header">
      <div className="wrap header-row">
        <Link href="/" className="brand">
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <circle cx="32" cy="32" r="29" fill="none" stroke="#c9a24b" strokeWidth="2" />
            <circle cx="32" cy="32" r="21" fill="none" stroke="#c9a24b" strokeWidth="1" opacity="0.5" />
            <path
              d="M12 32c6-9 13-13 20-13s14 4 20 13c-6 9-13 13-20 13s-14-4-20-13z"
              fill="none"
              stroke="#e6c36a"
              strokeWidth="2"
            />
            <circle cx="32" cy="32" r="6" fill="#e6c36a" />
          </svg>
          <span>
            <strong>{HOUSE_NAME}</strong>
            <span>{HOUSE_TAGLINE}</span>
          </span>
        </Link>
        <nav>
          <Link href="/">Shelf</Link>
          <Link href="/connect">Connect</Link>
          <Link href="/trust">Trust</Link>
          <Link href="/corrections">Corrections</Link>
          <Link href="/measurements">Measurements</Link>
        </nav>
      </div>
    </header>
  );
}
