import React from 'react';

interface TouchSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  hint?: string;
  formatValue?: (v: number) => string;
  onChange: (val: number) => void;
}

export const TouchSlider: React.FC<TouchSliderProps> = ({
  label,
  value,
  min,
  max,
  step,
  unit = '',
  hint,
  formatValue,
  onChange,
}) => {
  const display = formatValue
    ? formatValue(value)
    : `${Number.isInteger(step) ? Math.round(value) : value.toFixed(step < 0.05 ? 3 : 2)}${unit}`;

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-slate-200">{label}</span>
        <span className="rounded-md bg-slate-800/90 px-2.5 py-0.5 font-mono text-xs font-bold text-sky-300">
          {display}
        </span>
      </div>
      <input
        type="range"
        className="studio-slider"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
      {hint ? <p className="text-xs text-slate-400">{hint}</p> : null}
    </div>
  );
};
