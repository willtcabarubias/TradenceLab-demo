import { Wallet } from "lucide-react";
import { ProviderButton } from "./provider-button";

export function Web3Button({ busy, onClick }: { busy?: boolean; onClick?: () => void }) {
  return (
    <ProviderButton variant="glass" busy={busy} onClick={onClick}>
      <Wallet className="w-5 h-5" />
      <span className="font-semibold">Web3</span>
    </ProviderButton>
  );
}