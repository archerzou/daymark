import { Check } from "lucide-react";

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3" aria-label="Daymark">
      <span className={`${compact ? "size-9" : "size-11"} grid shrink-0 place-items-center rounded-[14px] bg-coral text-ink shadow-[0_7px_20px_rgba(231,140,97,.28)]`}>
        <Check strokeWidth={3} size={compact ? 19 : 22} />
      </span>
      <span className={`${compact ? "text-[19px]" : "text-2xl"} font-bold tracking-[-0.04em]`}>daymark<span className="text-coral">.</span></span>
    </div>
  );
}
