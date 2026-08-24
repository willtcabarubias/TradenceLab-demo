import React from "react";
import { ProviderButton } from "./provider-button";

const XIcon = (props: React.SVGProps<SVGSVGElement>) => ( <svg {...props} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5"> <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z"/> </svg> );

export function XButton({ busy, onClick }: { busy?: boolean; onClick?: () => void }) {
  return (
    <ProviderButton variant="glass" busy={busy} onClick={onClick}>
      {busy ? null : <XIcon />}
    </ProviderButton>
  );
}