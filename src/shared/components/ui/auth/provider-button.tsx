import React from "react";
import { Loader } from "lucide-react";
import { cn } from "@/lib/utils";

interface ProviderButtonProps {
  onClick?: () => void;
  busy?: boolean;
  variant?: "primary" | "glass";
  className?: string;
  children: React.ReactNode;
}

export function ProviderButton({ onClick, busy, variant = "glass", className, children }: ProviderButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className={cn("cursor-pointer w-full", variant === "glass" && "glass-button-wrap rounded-full", className)}
    >
      {variant === "glass" ? (
        <span className="glass-button relative z-10 block w-full rounded-full px-5 py-3 text-sm font-medium">
          <span className="glass-button-text flex items-center justify-center gap-2">
            {busy ? <Loader className="w-4 h-4 animate-spin" /> : children}
          </span>
        </span>
      ) : (
        <span className="relative z-10 block w-full rounded-full px-6 py-3.5 text-sm font-medium bg-white/10 text-foreground backdrop-blur-md border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_4px_24px_rgba(0,0,0,0.35)] hover:bg-[#E3A200] hover:text-[#0A0A0A] hover:border-transparent disabled:hover:bg-white/10 disabled:hover:text-foreground disabled:hover:border-white/15 transition-all duration-300">
          <span className="flex items-center justify-center gap-2">
            {busy ? <Loader className="w-4 h-4 animate-spin" /> : children}
          </span>
        </span>
      )}
    </button>
  );
}