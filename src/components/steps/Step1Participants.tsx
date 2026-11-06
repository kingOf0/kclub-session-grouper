import { useRef, useState } from 'react';
import { UploadIcon, UserCogIcon, XIcon, PlusIcon, AlertCircleIcon, Trash2Icon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { LevelBadge } from '../LevelBadge';
import { parseCSV } from '../../lib/csv';
import { LEVELS, LEVEL_DISPLAY, type Level, type Moderator, type Participant } from '../../types';
import { cn } from 'cn';

interface Props {
  csvParticipants: Participant[];
  markedModeratorIds: Set<string>;
  savedModerators: Moderator[];
  extraModerators: Moderator[];
  onCSVLoad: (participants: Participant[], autoMarked: Set<string>) => void;
  onEditParticipantName: (id: string, newName: string) => void;
  onToggleModerator: (id: string) => void;
  onAddExtraModerator: (mod: Moderator) => void;
  onRemoveExtraModerator: (id: string) => void;
  onSaveNewModerator: (mod: Moderator) => void;
  onAddParticipant: (p: Participant) => void;
  onRemoveParticipant: (id: string) => void;
}

export function Step1Participants({
  csvParticipants,
  markedModeratorIds,
  savedModerators,
  extraModerators,
  onCSVLoad,
  onEditParticipantName,
  onToggleModerator,
  onAddExtraModerator,
  onRemoveExtraModerator,
  onSaveNewModerator,
  onAddParticipant,
  onRemoveParticipant,
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [draggingFile, setDraggingFile] = useState(false);
  const [addModOpen, setAddModOpen] = useState(false);
  const [newModName, setNewModName] = useState('');
  const [newModLevel, setNewModLevel] = useState<Level>('b1');
  const [savedPickOpen, setSavedPickOpen] = useState(false);
  const [levelFilter, setLevelFilter] = useState<Level | 'all'>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [addParticipantOpen, setAddParticipantOpen] = useState(false);
  const [newParticipantName, setNewParticipantName] = useState('');
  const [newParticipantLevel, setNewParticipantLevel] = useState<Level>('b1');

  const sessionModeratorIds = new Set([
    ...Array.from(markedModeratorIds),
    ...extraModerators.map(m => m.id),
  ]);

  const sessionModerators: Moderator[] = [
    ...csvParticipants.filter(p => markedModeratorIds.has(p.id)),
    ...extraModerators,
  ];

  function handleFile(file: File) {
    file.text().then(text => {
      const { participants, errors: errs } = parseCSV(text);
      setErrors(errs);
      const autoMarked = new Set<string>(
        participants
          .filter(p =>
            savedModerators.some(
              m => m.name.toLowerCase().trim() === p.name.toLowerCase().trim(),
            ),
          )
          .map(p => p.id),
      );
      onCSVLoad(participants, autoMarked);
    });
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDraggingFile(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }

  function handleAddNewModerator() {
    if (!newModName.trim()) return;
    const mod: Moderator = {
      id: `manual_${Date.now()}`,
      name: newModName.trim(),
      level: newModLevel,
    };
    onAddExtraModerator(mod);
    onSaveNewModerator(mod);
    setNewModName('');
    setNewModLevel('b1');
    setAddModOpen(false);
  }

  function handleAddParticipant() {
    if (!newParticipantName.trim()) return;
    const p: Participant = {
      id: crypto.randomUUID(),
      name: newParticipantName.trim(),
      level: newParticipantLevel,
    };
    onAddParticipant(p);
    setNewParticipantName('');
    setNewParticipantLevel('b1');
    setAddParticipantOpen(false);
  }

  const savedNotInSession = savedModerators.filter(m => !sessionModeratorIds.has(m.id));

  const filteredParticipants =
    levelFilter === 'all'
      ? csvParticipants
      : csvParticipants.filter(p => p.level === levelFilter);

  const levelCounts = LEVELS.reduce(
    (acc, l) => {
      acc[l] = csvParticipants.filter(p => p.level === l).length;
      return acc;
    },
    {} as Record<Level, number>,
  );

  return (
    <div className="space-y-6">
      {/* Upload area */}
      <div
        className={cn(
          'flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 transition-colors',
          draggingFile
            ? 'border-blue-400 bg-blue-50'
            : 'border-gray-300 hover:border-blue-400 hover:bg-gray-50',
        )}
        onClick={() => fileRef.current?.click()}
        onDragOver={e => {
          e.preventDefault();
          setDraggingFile(true);
        }}
        onDragLeave={() => setDraggingFile(false)}
        onDrop={handleDrop}
      >
        <UploadIcon className="mb-2 size-8 text-gray-400" />
        <p className="font-medium text-gray-700">
          {csvParticipants.length > 0 ? 'Re-upload CSV' : 'Upload CSV'}
        </p>
        <p className="mt-1 text-sm text-gray-500">Drop file here or click to browse</p>
        <p className="mt-1 text-xs text-gray-400">Columns: name, english_level</p>
        <input
          ref={fileRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])}
        />
      </div>

      {/* Add participant dialog — always available */}
      <Dialog open={addParticipantOpen} onOpenChange={setAddParticipantOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Participant</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">Name</label>
              <Input
                value={newParticipantName}
                onChange={e => setNewParticipantName(e.target.value)}
                placeholder="Participant name"
                onKeyDown={e => e.key === 'Enter' && handleAddParticipant()}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">Level</label>
              <div className="flex flex-wrap gap-2">
                {LEVELS.map(l => (
                  <button
                    key={l}
                    onClick={() => setNewParticipantLevel(l)}
                    className={cn(
                      'rounded px-3 py-1 text-sm font-medium transition-colors',
                      newParticipantLevel === l
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200',
                    )}
                  >
                    {LEVEL_DISPLAY[l]}
                  </button>
                ))}
              </div>
            </div>
            <Button onClick={handleAddParticipant} className="w-full">
              Add Participant
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {csvParticipants.length === 0 && (
        <div className="text-center">
          <Button variant="outline" size="sm" onClick={() => setAddParticipantOpen(true)}>
            <PlusIcon className="size-3.5" />
            Add participant manually
          </Button>
        </div>
      )}

      {errors.length > 0 && (
        <div className="rounded-lg border border-orange-200 bg-orange-50 p-3">
          <div className="mb-1 flex items-center gap-2 text-sm font-medium text-orange-800">
            <AlertCircleIcon className="size-4" />
            {errors.length} parse warning{errors.length > 1 ? 's' : ''}
          </div>
          <ul className="space-y-0.5 text-xs text-orange-700">
            {errors.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        </div>
      )}

      {csvParticipants.length > 0 && (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Participant table */}
          <div className="lg:col-span-2">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold text-gray-900">
                Participants{' '}
                <span className="text-sm font-normal text-gray-500">
                  ({csvParticipants.length} total)
                </span>
              </h2>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" onClick={() => setAddParticipantOpen(true)}>
                  <PlusIcon className="size-3.5" />
                  Add
                </Button>
                <div className="flex gap-1">
                <button
                  className={cn(
                    'rounded px-2 py-0.5 text-xs font-medium transition-colors',
                    levelFilter === 'all'
                      ? 'bg-gray-800 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200',
                  )}
                  onClick={() => setLevelFilter('all')}
                >
                  All
                </button>
                {LEVELS.filter(l => levelCounts[l] > 0).map(l => (
                  <button
                    key={l}
                    className={cn(
                      'rounded px-2 py-0.5 text-xs font-medium transition-colors',
                      levelFilter === l
                        ? 'bg-gray-800 text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200',
                    )}
                    onClick={() => setLevelFilter(l)}
                  >
                    {LEVEL_DISPLAY[l]} ({levelCounts[l]})
                  </button>
                ))}
                </div>
              </div>
            </div>

            <div className="overflow-hidden rounded-lg border border-gray-200">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-3 py-2 text-left font-medium text-gray-600">Name</th>
                    <th className="px-3 py-2 text-left font-medium text-gray-600">Level</th>
                    <th className="px-3 py-2 text-center font-medium text-gray-600">Moderator</th>
                    <th className="w-8 px-2 py-2" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredParticipants.map(p => {
                    const isMod = markedModeratorIds.has(p.id);
                    return (
                      <tr
                        key={p.id}
                        className={cn(
                          'transition-colors',
                          isMod ? 'bg-blue-50' : 'hover:bg-gray-50',
                        )}
                      >
                        <td className="px-3 py-2">
                          {editingId === p.id ? (
                            <input
                              autoFocus
                              value={editingName}
                              onChange={e => setEditingName(e.target.value)}
                              onBlur={() => {
                                onEditParticipantName(p.id, editingName || p.name);
                                setEditingId(null);
                              }}
                              onKeyDown={e => {
                                if (e.key === 'Enter') {
                                  onEditParticipantName(p.id, editingName || p.name);
                                  setEditingId(null);
                                }
                                if (e.key === 'Escape') setEditingId(null);
                              }}
                              className="w-full rounded border border-blue-300 bg-white px-1.5 py-0.5 text-sm font-medium text-gray-900 outline-none focus:ring-2 focus:ring-blue-400"
                            />
                          ) : (
                            <span
                              className="cursor-text rounded px-1 font-medium text-gray-900 hover:bg-blue-50"
                              title="Click to edit name"
                              onClick={() => { setEditingId(p.id); setEditingName(p.name); }}
                            >
                              {p.name}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2">
                          <LevelBadge level={p.level} />
                        </td>
                        <td className="px-3 py-2 text-center">
                          <button
                            onClick={() => onToggleModerator(p.id)}
                            className={cn(
                              'rounded-full px-3 py-1 text-xs font-medium transition-colors',
                              isMod
                                ? 'bg-blue-600 text-white hover:bg-blue-700'
                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200',
                            )}
                          >
                            {isMod ? 'Moderator ✓' : 'Set as Mod'}
                          </button>
                        </td>
                        <td className="px-2 py-2">
                          <button
                            onClick={() => onRemoveParticipant(p.id)}
                            className="text-gray-300 transition-colors hover:text-red-500"
                            title="Remove participant"
                          >
                            <Trash2Icon className="size-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Session moderators panel */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold text-gray-900">
                <UserCogIcon className="mr-1 inline size-4 text-blue-600" />
                Session Moderators
                <span className="ml-1 text-sm font-normal text-gray-500">
                  ({sessionModerators.length})
                </span>
              </h2>
            </div>

            <div className="space-y-2">
              {sessionModerators.map(m => (
                <div
                  key={m.id}
                  className="flex items-center justify-between rounded-lg border border-blue-100 bg-blue-50 px-3 py-2"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-gray-900">{m.name}</span>
                    <LevelBadge level={m.level} />
                  </div>
                  <button
                    onClick={() => {
                      if (markedModeratorIds.has(m.id)) {
                        onToggleModerator(m.id);
                      } else {
                        onRemoveExtraModerator(m.id);
                      }
                    }}
                    className="text-gray-400 transition-colors hover:text-red-500"
                  >
                    <XIcon className="size-3.5" />
                  </button>
                </div>
              ))}

              {sessionModerators.length === 0 && (
                <p className="rounded-lg border border-dashed border-gray-200 p-4 text-center text-sm text-gray-400">
                  No moderators selected yet
                </p>
              )}
            </div>

            <div className="mt-3 flex flex-col gap-2">
              {/* Add from saved list */}
              {savedNotInSession.length > 0 && (
                <Dialog open={savedPickOpen} onOpenChange={setSavedPickOpen}>
                  <Button variant="outline" size="sm" className="w-full" onClick={() => setSavedPickOpen(true)}>
                    <PlusIcon className="size-3.5" />
                    Add from saved list
                  </Button>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Add Saved Moderator</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-2">
                      {savedNotInSession.map(m => (
                        <button
                          key={m.id}
                          onClick={() => {
                            onAddExtraModerator(m);
                            setSavedPickOpen(false);
                          }}
                          className="flex w-full items-center gap-3 rounded-lg border border-gray-200 px-3 py-2 text-left transition-colors hover:bg-gray-50"
                        >
                          <span className="font-medium text-gray-900">{m.name}</span>
                          <LevelBadge level={m.level} />
                        </button>
                      ))}
                    </div>
                  </DialogContent>
                </Dialog>
              )}

              {/* Add new moderator manually */}
              <Dialog open={addModOpen} onOpenChange={setAddModOpen}>
                <Button variant="outline" size="sm" className="w-full" onClick={() => setAddModOpen(true)}>
                  <PlusIcon className="size-3.5" />
                  Add new moderator
                </Button>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>New Moderator</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700">
                        Name
                      </label>
                      <Input
                        value={newModName}
                        onChange={e => setNewModName(e.target.value)}
                        placeholder="Moderator name"
                        onKeyDown={e => e.key === 'Enter' && handleAddNewModerator()}
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700">
                        Level
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {LEVELS.map(l => (
                          <button
                            key={l}
                            onClick={() => setNewModLevel(l)}
                            className={cn(
                              'rounded px-3 py-1 text-sm font-medium transition-colors',
                              newModLevel === l
                                ? 'bg-blue-600 text-white'
                                : 'bg-gray-100 text-gray-700 hover:bg-gray-200',
                            )}
                          >
                            {LEVEL_DISPLAY[l]}
                          </button>
                        ))}
                      </div>
                    </div>
                    <Button onClick={handleAddNewModerator} className="w-full">
                      Add Moderator
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
