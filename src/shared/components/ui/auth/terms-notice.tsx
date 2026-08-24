export function TermsNotice() {
  return (
    <div className="relative z-10 px-4 pb-6 text-center">
      <p className="text-[11px] leading-relaxed text-muted-foreground">
        By continuing, you agree to our{" "}
        <a href="/terms" className="text-foreground/80 hover:text-foreground underline underline-offset-2 transition-colors">
          Terms of Service
        </a>{" "}
        and{" "}
        <a href="/privacy" className="text-foreground/80 hover:text-foreground underline underline-offset-2 transition-colors">
          Privacy Policy
        </a>
      </p>
    </div>
  );
}