import { personDetails } from '../../lib/person';
import type { Participant } from '../../types';

/** Muted gender / age text shown next to a name; renders nothing when both are missing. */
export function PersonDetails({ person }: { person: Participant }) {
  const details = personDetails(person);
  if (!details) return null;
  return <span className="shrink-0 text-xs text-gray-500">{details}</span>;
}
