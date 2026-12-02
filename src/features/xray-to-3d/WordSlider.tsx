/**
 * Slider labelled in words ("narrower — as in the template — wider") with the raw
 * template multiplier shown small. Values are template multipliers, never millimetres.
 */
export function WordSlider({
  label,
  value,
  min,
  max,
  step,
  neutral,
  words,
  format,
  onChange,
  testId,
  compact = false,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  /** value that means "as in the template" */
  neutral: number;
  words: [string, string, string];
  format: (v: number) => string;
  onChange: (v: number) => void;
  testId?: string;
  compact?: boolean;
}) {
  const atNeutral = Math.abs(value - neutral) < step / 2;
  const word = atNeutral ? words[1] : value < neutral ? words[0] : words[2];
  return (
    <label className={`block min-w-0 ${compact ? 'py-0.5' : 'py-1'}`}>
      <span className="flex items-baseline gap-2 text-[12.5px] text-fg">
        <span className="min-w-0 truncate" title={label}>
          {label}
        </span>
        <span className="ml-auto shrink-0 font-mono text-[10.5px] text-fg-3 tabular-nums">{format(value)}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        data-testid={testId}
        aria-valuetext={`${word} (${format(value)})`}
        onChange={(e) => onChange(Number(e.target.value))}
        onDoubleClick={() => onChange(neutral)}
        className="mt-1 w-full accent-[var(--jv-accent)]"
      />
      <span className="grid grid-cols-[1fr_auto_1fr] items-baseline gap-1 text-[10.5px] text-fg-3">
        <span className="truncate">{words[0]}</span>
        <span className={`text-center text-[11.5px] whitespace-nowrap ${atNeutral ? 'text-fg-2' : 'font-medium text-accent'}`}>{word}</span>
        <span className="truncate text-right">{words[2]}</span>
      </span>
    </label>
  );
}

export const mulFmt = (v: number) => `×${v.toFixed(2)}`;
export const degFmt = (v: number) => `${v > 0 ? '+' : ''}${Math.round(v)}°`;
