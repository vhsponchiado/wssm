import { Input } from "@/components/ui/input";

/** Campo de celular brasileiro: o usuário digita só DDD + número; o +55 é fixo. */
export function PhoneField({ value, onChange, disabled }: { value: string; onChange: (digits: string) => void; disabled?: boolean }) {
  const mask = (digits: string) =>
    digits.length <= 2 ? digits : digits.length <= 6 ? `(${digits.slice(0, 2)}) ${digits.slice(2)}` : digits.length <= 10
      ? `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`
      : `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  return (
    <label className="grid gap-2 text-sm font-semibold">
      Número de destino
      <span className="flex gap-2">
        <span className="grid h-11 place-items-center rounded-xl border bg-muted px-3.5 text-sm font-medium text-muted-foreground">🇧🇷 +55</span>
        <Input inputMode="tel" autoComplete="tel-national" placeholder="(11) 99999-9999" disabled={disabled} value={mask(value)} onChange={(event) => onChange(event.target.value.replace(/\D/g, "").slice(0, 11))} />
      </span>
    </label>
  );
}
