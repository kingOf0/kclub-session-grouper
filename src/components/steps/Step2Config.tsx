import { useState } from 'react';
import { PlusIcon, Trash2Icon, AlertTriangleIcon, MapPinIcon, PencilIcon, CheckIcon, XIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { LevelBadge } from '../LevelBadge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { LEVELS, LEVEL_DISPLAY, type Level, type Location, type LocationConfig, type Moderator } from '../../types';
import { cn } from 'cn';

interface Props {
  locationConfigs: LocationConfig[];
  savedLocations: Location[];
  sessionModerators: Moderator[];
  onConfigsChange: (configs: LocationConfig[]) => void;
  onSaveLocation: (loc: Location) => void;
  onDeleteSavedLocation: (id: string) => void;
  onUpdateSavedLocation: (loc: Location) => void;
}

function LocationCard({
  config,
  location,
  sessionModerators,
  usedLevels,
  usedModeratorIds,
  onChange,
  onRemove,
}: {
  config: LocationConfig;
  location: Location;
  sessionModerators: Moderator[];
  usedLevels: Set<Level>;
  usedModeratorIds: Set<string>;
  onChange: (c: LocationConfig) => void;
  onRemove: () => void;
}) {
  function toggleLevel(l: Level) {
    const has = config.levels.includes(l);
    onChange({
      ...config,
      levels: has ? config.levels.filter(x => x !== l) : [...config.levels, l],
    });
  }

  function toggleModerator(id: string) {
    const has = config.moderatorIds.includes(id);
    onChange({
      ...config,
      moderatorIds: has ? config.moderatorIds.filter(x => x !== id) : [...config.moderatorIds, id],
    });
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5">
            <h3 className="text-base font-semibold text-gray-900">{location.name}</h3>
            {location.mapsUrl && (
              <a
                href={location.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-500 hover:text-blue-700"
                title="Open in Google Maps"
                onClick={e => e.stopPropagation()}
              >
                <MapPinIcon className="size-4" />
              </a>
            )}
          </div>
          {config.levels.length > 0 && (
            <div className="mt-1 flex flex-wrap gap-1">
              {config.levels
                .slice()
                .sort()
                .map(l => (
                  <LevelBadge key={l} level={l} />
                ))}
            </div>
          )}
        </div>
        <button
          onClick={onRemove}
          className="text-gray-400 transition-colors hover:text-red-500"
        >
          <Trash2Icon className="size-4" />
        </button>
      </div>

      {/* Level assignment */}
      <div className="mb-4">
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-500">
          Assign levels
        </p>
        <div className="flex flex-wrap gap-1.5">
          {LEVELS.map(l => {
            const selected = config.levels.includes(l);
            const usedByOther = usedLevels.has(l) && !selected;
            return (
              <button
                key={l}
                onClick={() => toggleLevel(l)}
                disabled={usedByOther}
                title={usedByOther ? 'Already assigned to another location' : undefined}
                className={cn(
                  'rounded px-2.5 py-1 text-xs font-semibold transition-colors',
                  selected
                    ? 'bg-blue-600 text-white'
                    : usedByOther
                      ? 'cursor-not-allowed bg-gray-100 text-gray-300'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200',
                )}
              >
                {LEVEL_DISPLAY[l]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Moderator assignment */}
      <div className="mb-4">
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-500">
          Moderators for this location
        </p>
        {sessionModerators.length === 0 ? (
          <p className="text-xs text-gray-400">No moderators in session yet (add in Step 1)</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {sessionModerators.map(m => {
              const selected = config.moderatorIds.includes(m.id);
              const usedByOther = usedModeratorIds.has(m.id) && !selected;
              return (
                <button
                  key={m.id}
                  onClick={() => !usedByOther && toggleModerator(m.id)}
                  disabled={usedByOther}
                  title={usedByOther ? 'Already assigned to another location' : undefined}
                  className={cn(
                    'flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors',
                    selected
                      ? 'bg-blue-600 text-white'
                      : usedByOther
                        ? 'cursor-not-allowed bg-gray-100 text-gray-300'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200',
                  )}
                >
                  {m.name}
                  <LevelBadge
                    level={m.level}
                    className={selected ? 'bg-blue-500 text-white' : usedByOther ? 'opacity-40' : ''}
                  />
                  {selected && <span className="ml-0.5">✓</span>}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Group size */}
      <div>
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-500">
          Max members per group
        </p>
        <div className="flex items-center gap-2">
          <Input
            type="number"
            min={1}
            max={20}
            value={config.maxGroupSize}
            onChange={e =>
              onChange({ ...config, maxGroupSize: Math.max(1, parseInt(e.target.value) || 5) })
            }
            className="w-20 text-center"
          />
          <span className="text-sm text-muted-foreground">people per group</span>
        </div>
      </div>
    </div>
  );
}

export function Step2Config({
  locationConfigs,
  savedLocations,
  sessionModerators,
  onConfigsChange,
  onSaveLocation,
  onDeleteSavedLocation,
  onUpdateSavedLocation,
}: Props) {
  const [addOpen, setAddOpen] = useState(false);
  const [newLocName, setNewLocName] = useState('');
  const [newLocMapsUrl, setNewLocMapsUrl] = useState('');
  const [savedPickOpen, setSavedPickOpen] = useState(false);
  const [editingLocId, setEditingLocId] = useState<string | null>(null);
  const [editingLocName, setEditingLocName] = useState('');
  const [editingLocMapsUrl, setEditingLocMapsUrl] = useState('');

  const usedLocationIds = new Set(locationConfigs.map(c => c.locationId));

  // Which levels are already assigned (across all other configs)
  function getUsedLevels(excludeLocationId: string): Set<Level> {
    const used = new Set<Level>();
    locationConfigs
      .filter(c => c.locationId !== excludeLocationId)
      .forEach(c => c.levels.forEach(l => used.add(l)));
    return used;
  }

  // Which moderators are already assigned to other locations
  function getUsedModeratorIds(excludeLocationId: string): Set<string> {
    const used = new Set<string>();
    locationConfigs
      .filter(c => c.locationId !== excludeLocationId)
      .forEach(c => c.moderatorIds.forEach(id => used.add(id)));
    return used;
  }

  function addLocation(loc: Location) {
    onSaveLocation(loc);
    onConfigsChange([
      ...locationConfigs,
      { locationId: loc.id, levels: [], moderatorIds: [], maxGroupSize: 5 },
    ]);
  }

  function handleAddNew() {
    if (!newLocName.trim()) return;
    const loc: Location = {
      id: crypto.randomUUID(),
      name: newLocName.trim(),
      ...(newLocMapsUrl.trim() ? { mapsUrl: newLocMapsUrl.trim() } : {}),
    };
    addLocation(loc);
    setNewLocName('');
    setNewLocMapsUrl('');
    setAddOpen(false);
  }

  function removeConfig(locationId: string) {
    onConfigsChange(locationConfigs.filter(c => c.locationId !== locationId));
  }

  function updateConfig(updated: LocationConfig) {
    onConfigsChange(locationConfigs.map(c => (c.locationId === updated.locationId ? updated : c)));
  }

  // Check for overlap warnings
  const overlapWarning = (() => {
    const seen = new Map<Level, string>();
    for (const config of locationConfigs) {
      for (const l of config.levels) {
        const loc = savedLocations.find(x => x.id === config.locationId);
        if (seen.has(l)) {
          return `Level ${LEVEL_DISPLAY[l]} is assigned to multiple locations`;
        }
        seen.set(l, loc?.name ?? '');
      }
    }
    return null;
  })();

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-gray-900">Locations</h2>
          <p className="text-sm text-gray-500">
            Add locations, assign English levels, and choose moderators.
          </p>
        </div>
        <div className="flex gap-2">
          {savedLocations.length > 0 && (
            <Dialog open={savedPickOpen} onOpenChange={setSavedPickOpen}>
              <Button variant="outline" size="sm" onClick={() => setSavedPickOpen(true)}>
                <PlusIcon className="size-3.5" />
                Saved location
              </Button>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Saved Locations</DialogTitle>
                </DialogHeader>
                <div className="space-y-2">
                  {savedLocations.map(loc => {
                    const alreadyAdded = usedLocationIds.has(loc.id);
                    const isEditing = editingLocId === loc.id;

                    if (isEditing) {
                      return (
                        <div key={loc.id} className="space-y-2 rounded-lg border border-blue-200 bg-blue-50 p-3">
                          <Input
                            autoFocus
                            value={editingLocName}
                            onChange={e => setEditingLocName(e.target.value)}
                            placeholder="Location name"
                          />
                          <div className="flex items-center gap-2">
                            <MapPinIcon className="size-4 shrink-0 text-gray-400" />
                            <Input
                              value={editingLocMapsUrl}
                              onChange={e => setEditingLocMapsUrl(e.target.value)}
                              placeholder="https://maps.google.com/... (optional)"
                            />
                          </div>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              className="flex-1"
                              onClick={() => {
                                if (!editingLocName.trim()) return;
                                onUpdateSavedLocation({
                                  ...loc,
                                  name: editingLocName.trim(),
                                  mapsUrl: editingLocMapsUrl.trim() || undefined,
                                });
                                setEditingLocId(null);
                              }}
                            >
                              <CheckIcon className="size-3.5" />
                              Save
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setEditingLocId(null)}
                            >
                              <XIcon className="size-3.5" />
                              Cancel
                            </Button>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div key={loc.id} className="flex items-center gap-2">
                        <button
                          disabled={alreadyAdded}
                          onClick={() => {
                            if (!alreadyAdded) {
                              addLocation(loc);
                              setSavedPickOpen(false);
                            }
                          }}
                          className={cn(
                            'flex flex-1 items-center justify-between rounded-lg border px-3 py-2.5 text-left transition-colors',
                            alreadyAdded
                              ? 'cursor-not-allowed border-gray-100 bg-gray-50 text-gray-400'
                              : 'border-gray-200 font-medium text-gray-900 hover:bg-gray-50',
                          )}
                        >
                          <span>
                            {loc.name}
                            {loc.mapsUrl && <MapPinIcon className="ml-1.5 inline size-3.5 text-blue-400" />}
                          </span>
                          {alreadyAdded && (
                            <span className="text-xs text-gray-400">Already added</span>
                          )}
                        </button>
                        <button
                          onClick={() => {
                            setEditingLocId(loc.id);
                            setEditingLocName(loc.name);
                            setEditingLocMapsUrl(loc.mapsUrl ?? '');
                          }}
                          className="shrink-0 text-gray-300 transition-colors hover:text-blue-500"
                          title="Edit location"
                        >
                          <PencilIcon className="size-4" />
                        </button>
                        <button
                          onClick={() => onDeleteSavedLocation(loc.id)}
                          className="shrink-0 text-gray-300 transition-colors hover:text-red-500"
                          title="Remove from saved"
                        >
                          <Trash2Icon className="size-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </DialogContent>
            </Dialog>
          )}

          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <Button size="sm" onClick={() => setAddOpen(true)}>
              <PlusIcon className="size-3.5" />
              New location
            </Button>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>New Location</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Location name
                  </label>
                  <Input
                    value={newLocName}
                    onChange={e => setNewLocName(e.target.value)}
                    placeholder="e.g. Holmes Cafe"
                    onKeyDown={e => e.key === 'Enter' && handleAddNew()}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Google Maps link <span className="font-normal text-gray-400">(optional)</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <MapPinIcon className="size-4 shrink-0 text-gray-400" />
                    <Input
                      value={newLocMapsUrl}
                      onChange={e => setNewLocMapsUrl(e.target.value)}
                      placeholder="https://maps.google.com/..."
                    />
                  </div>
                </div>
                <Button onClick={handleAddNew} className="w-full">
                  Add Location
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {overlapWarning && (
        <div className="flex items-center gap-2 rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-sm text-orange-800">
          <AlertTriangleIcon className="size-4 shrink-0" />
          {overlapWarning}
        </div>
      )}

      {locationConfigs.length === 0 && (
        <div className="rounded-xl border border-dashed border-gray-200 p-10 text-center">
          <p className="text-gray-400">No locations added yet. Add a location to get started.</p>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {locationConfigs.map(config => {
          const loc = savedLocations.find(l => l.id === config.locationId);
          if (!loc) return null;
          return (
            <LocationCard
              key={config.locationId}
              config={config}
              location={loc}
              sessionModerators={sessionModerators}
              usedLevels={getUsedLevels(config.locationId)}
              usedModeratorIds={getUsedModeratorIds(config.locationId)}
              onChange={updateConfig}
              onRemove={() => removeConfig(config.locationId)}
            />
          );
        })}
      </div>
    </div>
  );
}
