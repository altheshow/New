import { CARD_VAULT_LINE, CARD_VAULT_TERM } from "@/lib/card-vault";

/**
 * The term, printed (Al's confirmed decision, 2026-12-04): the same
 * words wherever the Card & Vault method is named — the gate, the
 * sign-in page, the card's own page, the footer. One component, one
 * source, so it stays fresh and never drifts.
 */
export default function CardVaultLine() {
  return (
    <p className="card-vault-line">
      <strong>{CARD_VAULT_TERM}</strong> {CARD_VAULT_LINE}
    </p>
  );
}
