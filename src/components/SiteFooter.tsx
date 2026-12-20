import { CARD_VAULT_LINE, CARD_VAULT_TERM } from "@/lib/card-vault";
import { CONTACT_EMAIL, HOUSE_FINGERPRINT, KEEPER_LINE } from "@/lib/site";

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <p>{KEEPER_LINE}</p>
        <p>
          <strong>{CARD_VAULT_TERM}</strong> {CARD_VAULT_LINE}
        </p>
        <p className="muted">
          Hunters & Watchmen · Al Schoffer · House key fingerprint {HOUSE_FINGERPRINT} · {CONTACT_EMAIL}
        </p>
      </div>
    </footer>
  );
}
