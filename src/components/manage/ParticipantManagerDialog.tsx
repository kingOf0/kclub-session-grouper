import { useMemo, useState } from 'react';
import { CheckIcon, PencilIcon, PlusIcon, SearchIcon, Trash2Icon, XIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { LevelBadge } from '../LevelBadge';
import { PersonForm } from '../shared/PersonForm';
import { EMPTY_DRAFT, draftFromPerson, personFromDraft, type PersonDraft } from '../../lib/person';
import type { Participant } from '../../types';
import { cn } from 'cn';

type Filter = 'all' | 'participants' | 'moderators';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Every person in the session (participants + moderators). */
  people: Participant[];
  moderatorIds: Set<string>;
  /** personId → short "where they sit" label. */
  placement: Map<string, string>;
  onAdd: (p: Participant, asModerator: boolean) => void;
  onUpdate: (p: Participant) => void;
  onRemove: (id: string) => void;
  onToggleModerator: (id: string) => void;
}

export function ParticipantManagerDialog({
  open,
  onOpenChange,
  people,
  moderatorIds,
  placement,
  onAdd,
  onUpdate,
  onRemove,
  onToggleModerator,
}: Props) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [adding, setAdding] = useState(false);
  const [addDraft, setAddDraft] = useState<PersonDraft>(EMPTY_DRAFT);
  const [addAsMod, setAddAsMod] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<PersonDraft>(EMPTY_DRAFT);
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);

  const visible = useMemo(() => {
    const q = query.toLowerCase().trim();
    return people
      .filter(p => {
        const isMod = moderatorIds.has(p.id);
        if (filter === 'participants' && isMod) return false;
        if (filter === 'moderators' && !isMod) return false;
        return !q || p.name.toLowerCase().includes(q);
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [people, moderatorIds, query, filter]);

  const modCount = people.filter(p => moderatorIds.has(p.id)).length;

  function submitAdd() {
    const p = personFromDraft(addDraft, crypto.randomUUID());
    if (!p) return;
    onAdd(p, addAsMod);
    setAddDraft(EMPTY_DRAFT);
    setAddAsMod(false);
    setAdding(false);
  }

  function startEdit(p: Participant) {
    setEditingId(p.id);
    setEditDraft(draftFromPerson(p));
    setConfirmRemoveId(null);
  }

  function submitEdit() {
    if (!editingId) return;
    const p = personFromDraft(editDraft, editingId);
    if (!p) return;
    onUpdate(p);
    setEditingId(null);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>People</DialogTitle>
          <DialogDescription>
            {people.length - modCount} participants · {modCount} moderators. Changes keep the
            current plan; new people land in Unassigned.
          </DialogDescription>
        </DialogHeader>

        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-40 flex-1">
            <SearchIcon className="absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-gray-400" />
            <Input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search name"
              className="pl-8"
            />
          </div>
          <div className="flex gap-1">
            {(['all', 'participants', 'moderators'] as const).map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={cn(
                  'rounded px-2 py-1 text-xs font-medium capitalize transition-colors',
                  filter === f ? 'bg-gray-800 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200',
                )}
              >
                {f}
              </button>
            ))}
          </div>
          <Button size="sm" onClick={() => setAdding(a => !a)} variant={adding ? 'outline' : 'default'}>
            {adding ? <XIcon className="size-3.5" /> : <PlusIcon className="size-3.5" />}
            {adding ? 'Cancel' : 'Add person'}
          </Button>
        </div>

        {adding && (
          <div className="space-y-3 rounded-lg border border-blue-200 bg-blue-50/50 p-3">
            <PersonForm value={addDraft} onChange={setAddDraft} onSubmit={submitAdd} autoFocus />
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={addAsMod}
                onChange={e => setAddAsMod(e.target.checked)}
                className="size-4 accent-blue-600"
              />
              Add as moderator
            </label>
            <Button className="w-full" onClick={submitAdd} disabled={!addDraft.name.trim()}>
              Add
            </Button>
          </div>
        )}

        {/* List */}
        <div className="max-h-[55vh] divide-y divide-gray-100 overflow-y-auto rounded-lg border border-gray-200">
          {visible.length === 0 && (
            <p className="p-6 text-center text-sm text-gray-400">No one matches.</p>
          )}
          {visible.map(p => {
            const isMod = moderatorIds.has(p.id);

            if (editingId === p.id) {
              return (
                <div key={p.id} className="space-y-3 bg-blue-50/50 p-3">
                  <PersonForm value={editDraft} onChange={setEditDraft} onSubmit={submitEdit} autoFocus />
                  <div className="flex gap-2">
                    <Button size="sm" className="flex-1" onClick={submitEdit} disabled={!editDraft.name.trim()}>
                      <CheckIcon className="size-3.5" />
                      Save
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setEditingId(null)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              );
            }

            if (confirmRemoveId === p.id) {
              return (
                <div key={p.id} className="flex items-center gap-2 bg-red-50 px-3 py-2">
                  <span className="flex-1 text-sm text-red-800">
                    Remove <strong>{p.name}</strong> from the session?
                  </span>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => {
                      onRemove(p.id);
                      setConfirmRemoveId(null);
                    }}
                  >
                    Remove
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setConfirmRemoveId(null)}>
                    Cancel
                  </Button>
                </div>
              );
            }

            const extras = [p.gender, p.age].filter(Boolean).join(' · ');
            return (
              <div
                key={p.id}
                className={cn('flex items-center gap-2 px-3 py-2', isMod && 'bg-blue-50/60')}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-medium text-gray-900">{p.name}</span>
                    <LevelBadge level={p.level} />
                  </div>
                  <p className="truncate text-xs text-gray-400">
                    {[extras, placement.get(p.id) ?? (isMod ? 'No group' : 'Unassigned')]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
                <button
                  onClick={() => onToggleModerator(p.id)}
                  className={cn(
                    'shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors',
                    isMod
                      ? 'bg-blue-600 text-white hover:bg-blue-700'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200',
                  )}
                >
                  {isMod ? 'Moderator ✓' : 'Set as Mod'}
                </button>
                <button
                  onClick={() => startEdit(p)}
                  className="shrink-0 p-1 text-gray-300 transition-colors hover:text-blue-500"
                  title="Edit"
                >
                  <PencilIcon className="size-3.5" />
                </button>
                <button
                  onClick={() => {
                    setConfirmRemoveId(p.id);
                    setEditingId(null);
                  }}
                  className="shrink-0 p-1 text-gray-300 transition-colors hover:text-red-500"
                  title="Remove"
                >
                  <Trash2Icon className="size-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
