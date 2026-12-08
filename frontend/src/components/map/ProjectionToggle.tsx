import type { ProjectionMode } from '../../utils/mapUrlState';

const OPTIONS: { value: ProjectionMode; label: string }[] = [
  { value: 'flat', label: '2D Map' },
  { value: 'globe', label: '3D Globe' },
];

interface ProjectionToggleProps {
  value: ProjectionMode;
  onChange: (value: ProjectionMode) => void;
}

export function ProjectionToggle({ value, onChange }: ProjectionToggleProps) {
  return (
    <div
      role="radiogroup"
      aria-label="Map projection"
      className="flex rounded-full bg-paper p-1 shadow"
    >
      {OPTIONS.map((option) => {
        const checked = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={checked}
            onClick={() => {
              onChange(option.value);
            }}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
              checked ? 'bg-ink text-paper' : 'text-ink hover:bg-ink/10'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
