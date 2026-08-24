import { Fingerprint } from "lucide-react";
import { ProviderButton } from "./provider-button";

export function PasskeyButton({ busy, onClick }: { busy?: boolean; onClick?: () => void }) {
  return (
    <ProviderButton variant="glass" busy={busy} onClick={onClick}>
      {busy ? null : <Fingerprint className="w-5 h-5" />}
      <span className="font-semibold">Passkey</span>
    </ProviderButton>
  );
}