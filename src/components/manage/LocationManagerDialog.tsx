import { useMemo, useState } from 'react';
import { MapPinIcon, PlusIcon, Trash2Icon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { LevelBadge } from '../LevelBadge';
import { LevelMultiPicker } from '../shared/LevelPicker';
import { locationImpact, type Plan } from '../../lib/plan';
import type { Level, Location, LocationConfig } from '../../types';
import { cn } from 'cn';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  locationConfigs: LocationConfig[];
  savedLocations: Location[];
  plan: Plan;
  onAdd: (location: Location, levels: Level[], maxGroupSize: number) => void;
  onRemove: (locationId: string) => void;
}

type Source = 'saved' | 'new';

export function LocationManagerDialog({
  open,
  onOpenChange,
  locationConfigs,
  savedLocations,
  plan,
  onAdd,
  onRemove,
}: Props) {
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [source, setSource] = useState<Source>('saved');
  const [savedId, setSavedId] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [newMapsUrl, setNewMapsUrl] = useState('');
  const [levels, setLevels] = useState<Level[]>([]);
  const [maxGroupSize, setMaxGroupSize] = useState(5);

  const inSession = new Set(locationConfigs.map(c => c.locationId));
  const availableSaved = savedLocations.filter(l => !inSession.has(l.id));
  const usedLevels = useMemo(
    () => new Set(locationConfigs.flatMap(c => c.levels)),
    [locationConfigs],
  );
  const effectiveSource: Source = availableSaved.length === 0 ? 'new' : source;

  function resetAdd() {
    setAdding(false);
    setSavedId(null);
    setNewName('');
    setNewMapsUrl('');
    setLevels([]);
    setMaxGroupSize(5);
  }

  function submitAdd() {
    let loc: Location | undefined;
    if (effectiveSource === 'saved') {
      loc = availableSaved.find(l => l.id === savedId);
    } else if (newName.trim()) {
      loc = {
        id: crypto.randomUUID(),
        name: newName.trim(),
        ...(newMapsUrl.trim() ? { mapsUrl: newMapsUrl.trim() } : {}),
      };
    }
    if (!loc) return;
    onAdd(loc, levels, maxGroupSize);
    resetAdd();
  }

  const canAdd = effectiveSource === 'saved' ? !!savedId : !!newName.trim();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Locations</DialogTitle>
          <DialogDescription>
            New locations start with no groups — use “Add Group” and drag people in. Removing a
            location sends its people to Unassigned.
          </DialogDescription>
        </DialogHeader>

        {/* Session locations */}
        <div className="max-h-[40vh] divide-y divide-gray-100 overflow-y-auto rounded-lg border border-gray-200">
          {locationConfigs.length === 0 && (
            <p className="p-6 text-center text-sm text-gray-400">No locations in this session.</p>
          )}
          {locationConfigs.map(c => {
            const loc = savedLocations.find(l => l.id === c.locationId);
            const impact = locationImpact(plan, c.locationId);

            if (confirmRemoveId === c.locationId) {
              return (
                <div key={c.locationId} className="space-y-2 bg-red-50 px-3 py-2">
                  <p className="text-sm text-red-800">
                    Remove <strong>{loc?.name ?? 'location'}</strong>?{' '}
                    {impact.groups > 0
                      ? `${impact.groups} group${impact.groups !== 1 ? 's' : ''} deleted, ${impact.members} people move to Unassigned${impact.moderators ? `, ${impact.moderators} moderator${impact.moderators !== 1 ? 's' : ''} freed` : ''}.`
                      : 'It has no groups.'}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => {
                        onRemove(c.locationId);
                        setConfirmRemoveId(null);
                      }}
                    >
                      Remove
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setConfirmRemoveId(null)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              );
            }

            return (
              <div key={c.locationId} className="flex items-center gap-2 px-3 py-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate font-medium text-gray-900">{loc?.name ?? 'Unknown'}</span>
                    {loc?.mapsUrl && <MapPinIcon className="size-3.5 shrink-0 text-blue-400" />}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1">
                    {[...c.levels].sort().map(l => (
                      <LevelBadge key={l} level={l} />
                    ))}
                    <span className="text-xs text-gray-400">
                      {impact.groups} group{impact.groups !== 1 ? 's' : ''} · {impact.members} people
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setConfirmRemoveId(c.locationId)}
                  className="shrink-0 p-1 text-gray-300 transition-colors hover:text-red-500"
                  title="Remove from session"
                >
                  <Trash2Icon className="size-4" />
                </button>
              </div>
            );
          })}
        </div>

        {!adding ? (
          <Button variant="outline" onClick={() => setAdding(true)}>
            <PlusIcon className="size-3.5" />
            Add location
          </Button>
        ) : (
          <div className="space-y-3 rounded-lg border border-blue-200 bg-blue-50/50 p-3">
            {availableSaved.length > 0 && (
              <div className="flex gap-1">
                {(['saved', 'new'] as const).map(s => (
                  <button
                    key={s}
                    onClick={() => setSource(s)}
                    className={cn(
                      'rounded px-2.5 py-1 text-xs font-medium transition-colors',
                      effectiveSource === s
                        ? 'bg-gray-800 text-white'
                        : 'bg-white text-gray-600 hover:bg-gray-100',
                    )}
                  >
                    {s === 'saved' ? 'Saved' : 'New'}
                  </button>
                ))}
              </div>
            )}

            {effectiveSource === 'saved' ? (
              <div className="max-h-40 space-y-1.5 overflow-y-auto">
                {availableSaved.map(l => (
                  <button
                    key={l.id}
                    onClick={() => setSavedId(l.id)}
                    className={cn(
                      'flex w-full items-center gap-1.5 rounded-lg border px-3 py-2 text-left text-sm font-medium transition-colors',
                      savedId === l.id
                        ? 'border-blue-400 bg-white text-blue-700'
                        : 'border-gray-200 bg-white text-gray-900 hover:bg-gray-50',
                    )}
                  >
                    {l.name}
                    {l.mapsUrl && <MapPinIcon className="size-3.5 text-blue-400" />}
                  </button>
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                <Input
                  autoFocus
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                  placeholder="Location name, e.g. Holmes Cafe"
                />
                <div className="flex items-center gap-2">
                  <MapPinIcon className="size-4 shrink-0 text-gray-400" />
                  <Input
                    value={newMapsUrl}
                    onChange={e => setNewMapsUrl(e.target.value)}
                    placeholder="https://maps.google.com/... (optional)"
                  />
                </div>
              </div>
            )}

            <div>
              <p className="mb-1.5 text-xs font-medium tracking-wide text-gray-500 uppercase">
                Levels <span className="font-normal normal-case">(used on regenerate)</span>
              </p>
              <LevelMultiPicker value={levels} onChange={setLevels} disabledLevels={usedLevels} />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium tracking-wide text-gray-500 uppercase">
                Max per group
              </span>
              <Input
                type="number"
                min={1}
                max={20}
                value={maxGroupSize}
                onChange={e => setMaxGroupSize(Math.max(1, parseInt(e.target.value) || 5))}
                className="w-20 text-center"
              />
            </div>

            <div className="flex gap-2">
              <Button className="flex-1" onClick={submitAdd} disabled={!canAdd}>
                Add
              </Button>
              <Button variant="outline" onClick={resetAdd}>
                Cancel
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
