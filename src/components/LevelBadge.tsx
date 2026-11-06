import { cn } from 'cn';
import { LEVEL_COLORS, LEVEL_DISPLAY, type Level } from '../types';

interface Props {
  level: Level;
  className?: string;
}

export function LevelBadge({ level, className }: Props) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded px-1.5 py-0.5 text-xs font-semibold',
        LEVEL_COLORS[level],
        className,
      )}
    >
      {LEVEL_DISPLAY[level]}
    </span>
  );
}
