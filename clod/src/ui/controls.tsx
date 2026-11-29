import { useId } from 'react';

interface Option<T extends string | number> {
  value: T;
  label: string;
}

/** A row of radio buttons drawn as one ruled strip. */
export function Segmented<T extends string | number>({
  legend,
  options,
  value,
  onChange,
  disabled,
}: {
  legend: string;
  options: Option<T>[];
  value: T;
  onChange(value: T): void;
  disabled?: (value: T) => boolean;
}) {
  const name = useId();
  return (
    <fieldset className="segmented">
      <legend>{legend}</legend>
      <div className="segments">
        {options.map((o) => (
          <label key={String(o.value)} className={disabled?.(o.value) ? 'is-disabled' : undefined}>
            <input
              type="radio"
              name={name}
              value={String(o.value)}
              checked={o.value === value}
              disabled={disabled?.(o.value)}
              onChange={() => onChange(o.value)}
            />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
