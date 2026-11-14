import { cn } from 'cn';
import { LEVELS, LEVEL_DISPLAY, type Level } from '../../types';

interface SingleProps {
  value: Level;
  onChange: (l: Level) => void;
}

/** Single-select level buttons. */
export function LevelPicker({ value, onChange }: SingleProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {LEVELS.map(l => (
        <button
          key={l}
          type="button"
          onClick={() => onChange(l)}
          className={cn(
            'rounded px-3 py-1 text-sm font-medium transition-colors',
            value === l ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200',
          )}
        >
          {LEVEL_DISPLAY[l]}
        </button>
      ))}
    </div>
  );
}

interface MultiProps {
  value: Level[];
  onChange: (l: Level[]) => void;
  /** Levels taken elsewhere; shown disabled unless already selected. */
  disabledLevels?: Set<Level>;
}

/** Multi-select level buttons. */
export function LevelMultiPicker({ value, onChange, disabledLevels }: MultiProps) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {LEVELS.map(l => {
        const selected = value.includes(l);
        const disabled = !selected && !!disabledLevels?.has(l);
        return (
          <button
            key={l}
            type="button"
            disabled={disabled}
            title={disabled ? 'Already assigned to another location' : undefined}
            onClick={() => onChange(selected ? value.filter(x => x !== l) : [...value, l])}
            className={cn(
              'rounded px-2.5 py-1 text-xs font-semibold transition-colors',
              selected
                ? 'bg-blue-600 text-white'
                : disabled
                  ? 'cursor-not-allowed bg-gray-100 text-gray-300'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200',
            )}
          >
            {LEVEL_DISPLAY[l]}
          </button>
        );
      })}
    </div>
  );
}
