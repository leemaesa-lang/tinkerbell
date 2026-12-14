import type { ChangeEvent } from "react";

export function PhoneVisibilityToggle({
  checked,
  busy = false,
  disabled = false,
  ariaLabel,
  onChange,
}: {
  checked: boolean;
  busy?: boolean;
  disabled?: boolean;
  ariaLabel: string;
  onChange: (checked: boolean) => void;
}) {
  const blocked = disabled || busy;

  return (
    <label className={`inline-flex min-h-8 max-w-full items-center gap-2 text-[13px] font-semibold text-slate-800 ${blocked ? "cursor-not-allowed opacity-60" : "cursor-pointer hover:text-orange-700"}`}>
      <input
        type="checkbox"
        aria-label={ariaLabel}
        checked={checked}
        disabled={blocked}
        onChange={(event: ChangeEvent<HTMLInputElement>) => onChange(event.target.checked)}
        className="h-4 w-4 shrink-0 accent-orange-600"
      />
      <span>전화번호 표시</span>
    </label>
  );
}
