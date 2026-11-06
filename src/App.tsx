import { useEffect, useMemo, useState } from 'react';
import { ChevronRightIcon, ChevronLeftIcon, Trash2Icon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Step1Participants } from './components/steps/Step1Participants';
import { Step2Config } from './components/steps/Step2Config';
import { PlanView } from './components/plan/PlanView';
import { PrintView } from './components/PrintView';
import { generateGroups } from './lib/algorithm';
import { storage } from './lib/storage';
import type { Group, Location, LocationConfig, Moderator, Participant } from './types';
import { cn } from 'cn';

const STEPS = ['Participants', 'Locations', 'Plan'] as const;

function initFromSession<T>(key: keyof ReturnType<typeof storage.getSession>, fallback: T): T {
  const session = storage.getSession();
  return session ? (session[key] as unknown as T) ?? fallback : fallback;
}

export default function App() {
  const [step, setStep] = useState<0 | 1 | 2>(() => initFromSession('step', 0));

  const [csvParticipants, setCsvParticipants] = useState<Participant[]>(() =>
    initFromSession('csvParticipants', []),
  );
  const [markedModeratorIds, setMarkedModeratorIds] = useState<Set<string>>(
    () => new Set<string>(initFromSession('markedModeratorIds', [] as string[])),
  );
  const [extraModerators, setExtraModerators] = useState<Moderator[]>(() =>
    initFromSession('extraModerators', []),
  );
  const [savedModerators, setSavedModerators] = useState<Moderator[]>(() =>
    storage.getModerators(),
  );

  const [locationConfigs, setLocationConfigs] = useState<LocationConfig[]>(() =>
    initFromSession('locationConfigs', []),
  );
  const [savedLocations, setSavedLocations] = useState<Location[]>(() =>
    storage.getLocations(),
  );

  const [groups, setGroups] = useState<Group[]>(() => initFromSession('groups', []));
  const [unassigned, setUnassigned] = useState<string[]>(() =>
    initFromSession('unassigned', []),
  );
  const [planGenerated, setPlanGenerated] = useState(() =>
    initFromSession('planGenerated', false),
  );

  // Persist session state to localStorage whenever it changes
  useEffect(() => {
    storage.setSession({
      csvParticipants,
      markedModeratorIds: Array.from(markedModeratorIds),
      extraModerators,
      locationConfigs,
      groups,
      unassigned,
      step,
      planGenerated,
    });
  }, [csvParticipants, markedModeratorIds, extraModerators, locationConfigs, groups, unassigned, step, planGenerated]);

  const sessionModerators = useMemo<Moderator[]>(() => {
    const fromCSV = csvParticipants.filter(p => markedModeratorIds.has(p.id));
    const fromCSVIds = new Set(fromCSV.map(m => m.id));
    const extra = extraModerators.filter(m => !fromCSVIds.has(m.id));
    return [...fromCSV, ...extra];
  }, [csvParticipants, markedModeratorIds, extraModerators]);

  const sessionParticipants = useMemo<Participant[]>(
    () => csvParticipants.filter(p => !markedModeratorIds.has(p.id)),
    [csvParticipants, markedModeratorIds],
  );

  function handleCSVLoad(participants: Participant[], autoMarked: Set<string>) {
    setCsvParticipants(participants);
    setMarkedModeratorIds(autoMarked);
    setExtraModerators([]);
  }

  function handleEditParticipantName(id: string, newName: string) {
    if (!newName.trim()) return;
    setCsvParticipants(prev => prev.map(p => (p.id === id ? { ...p, name: newName.trim() } : p)));
    setExtraModerators(prev => prev.map(m => (m.id === id ? { ...m, name: newName.trim() } : m)));
  }

  function handleAddParticipant(p: Participant) {
    setCsvParticipants(prev => [...prev, p]);
  }

  function handleRemoveParticipant(id: string) {
    setCsvParticipants(prev => prev.filter(x => x.id !== id));
    setMarkedModeratorIds(prev => { const next = new Set(prev); next.delete(id); return next; });
    setExtraModerators(prev => prev.filter(m => m.id !== id));
    setLocationConfigs(configs =>
      configs.map(c => ({ ...c, moderatorIds: c.moderatorIds.filter(mid => mid !== id) })),
    );
  }

  function handleToggleModerator(id: string) {
    setMarkedModeratorIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
        // Remove from all location configs
        setLocationConfigs(configs =>
          configs.map(c => ({
            ...c,
            moderatorIds: c.moderatorIds.filter(mid => mid !== id),
          })),
        );
      } else {
        next.add(id);
        const p = csvParticipants.find(x => x.id === id);
        if (p) {
          const alreadySaved = savedModerators.some(
            m => m.name.toLowerCase().trim() === p.name.toLowerCase().trim(),
          );
          if (!alreadySaved) {
            const updated = [...savedModerators, p];
            setSavedModerators(updated);
            storage.setModerators(updated);
          }
        }
      }
      return next;
    });
  }

  function handleAddExtraModerator(mod: Moderator) {
    setExtraModerators(prev => (prev.some(m => m.id === mod.id) ? prev : [...prev, mod]));
  }

  function handleRemoveExtraModerator(id: string) {
    setExtraModerators(prev => prev.filter(m => m.id !== id));
    setLocationConfigs(configs =>
      configs.map(c => ({ ...c, moderatorIds: c.moderatorIds.filter(mid => mid !== id) })),
    );
  }

  function handleSaveNewModerator(mod: Moderator) {
    const alreadySaved = savedModerators.some(
      m => m.name.toLowerCase().trim() === mod.name.toLowerCase().trim(),
    );
    if (!alreadySaved) {
      const updated = [...savedModerators, mod];
      setSavedModerators(updated);
      storage.setModerators(updated);
    }
  }

  function handleSaveLocation(loc: Location) {
    if (!savedLocations.some(l => l.id === loc.id)) {
      const updated = [...savedLocations, loc];
      setSavedLocations(updated);
      storage.setLocations(updated);
    }
  }

  function handleDeleteSavedLocation(id: string) {
    const updated = savedLocations.filter(l => l.id !== id);
    setSavedLocations(updated);
    storage.setLocations(updated);
  }

  function handleUpdateSavedLocation(loc: Location) {
    const updated = savedLocations.map(l => (l.id === loc.id ? loc : l));
    setSavedLocations(updated);
    storage.setLocations(updated);
  }

  function runGenerate() {
    const result = generateGroups(sessionParticipants, sessionModerators, locationConfigs);
    setGroups(result.groups);
    setUnassigned(result.unassigned.map(p => p.id));
    setPlanGenerated(true);
  }

  function handleNext() {
    if (step === 1) runGenerate();
    setStep(s => Math.min(2, s + 1) as 0 | 1 | 2);
  }

  function handleBack() {
    setStep(s => Math.max(0, s - 1) as 0 | 1 | 2);
  }

  function handleClearAll() {
    if (!window.confirm('Clear all session data? This cannot be undone.')) return;
    setCsvParticipants([]);
    setMarkedModeratorIds(new Set());
    setExtraModerators([]);
    setLocationConfigs([]);
    setGroups([]);
    setUnassigned([]);
    setPlanGenerated(false);
    setStep(0);
    storage.clearSession();
  }

  const canProceed =
    step === 0
      ? csvParticipants.length > 0
      : step === 1
        ? locationConfigs.length > 0 && locationConfigs.some(c => c.levels.length > 0)
        : false;

  return (
    <>
      <PrintView
        groups={groups}
        locationConfigs={locationConfigs}
        savedLocations={savedLocations}
        participants={sessionParticipants}
        sessionModerators={sessionModerators}
      />

      <div className="min-h-screen bg-gray-50 print:hidden">
        {/* Header */}
        <header className="sticky top-0 z-10 border-b border-gray-200 bg-white shadow-sm">
          <div className="mx-auto max-w-6xl px-4 py-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div>
                  <h1 className="text-lg font-bold text-gray-900">Speaking Club Planner</h1>
                  <p className="text-xs text-gray-500">Session seat plan generator</p>
                </div>
                {(csvParticipants.length > 0 || locationConfigs.length > 0) && (
                  <button
                    onClick={handleClearAll}
                    className="flex items-center gap-1 rounded px-2 py-1 text-xs text-gray-400 transition-colors hover:bg-red-50 hover:text-red-500"
                    title="Clear all session data"
                  >
                    <Trash2Icon className="size-3" />
                    Clear all
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1">
                {STEPS.map((s, i) => (
                  <div key={s} className="flex items-center gap-1">
                    <div
                      className={cn(
                        'flex h-7 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors',
                        i === step
                          ? 'bg-blue-600 text-white'
                          : i < step
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-gray-100 text-gray-400',
                      )}
                    >
                      <span
                        className={cn(
                          'flex size-4 items-center justify-center rounded-full text-[10px] font-bold',
                          i === step ? 'bg-white/20' : i < step ? 'bg-blue-200' : 'bg-gray-200',
                        )}
                      >
                        {i < step ? '✓' : i + 1}
                      </span>
                      {s}
                    </div>
                    {i < STEPS.length - 1 && (
                      <ChevronRightIcon className="size-3 text-gray-300" />
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="mx-auto max-w-6xl px-4 py-6">
          {step === 0 && (
            <Step1Participants
              csvParticipants={csvParticipants}
              markedModeratorIds={markedModeratorIds}
              savedModerators={savedModerators}
              extraModerators={extraModerators}
              onCSVLoad={handleCSVLoad}
              onEditParticipantName={handleEditParticipantName}
              onToggleModerator={handleToggleModerator}
              onAddExtraModerator={handleAddExtraModerator}
              onRemoveExtraModerator={handleRemoveExtraModerator}
              onSaveNewModerator={handleSaveNewModerator}
              onAddParticipant={handleAddParticipant}
              onRemoveParticipant={handleRemoveParticipant}
            />
          )}

          {step === 1 && (
            <Step2Config
              locationConfigs={locationConfigs}
              savedLocations={savedLocations}
              sessionModerators={sessionModerators}
              onConfigsChange={setLocationConfigs}
              onSaveLocation={handleSaveLocation}
              onDeleteSavedLocation={handleDeleteSavedLocation}
              onUpdateSavedLocation={handleUpdateSavedLocation}
            />
          )}

          {step === 2 && planGenerated && (
            <PlanView
              groups={groups}
              unassigned={unassigned}
              locationConfigs={locationConfigs}
              savedLocations={savedLocations}
              participants={sessionParticipants}
              sessionModerators={sessionModerators}
              onGroupsChange={setGroups}
              onUnassignedChange={setUnassigned}
              onRegenerate={runGenerate}
              onPrint={() => window.print()}
            />
          )}
        </main>

        {/* Footer nav */}
        <div className="sticky bottom-0 border-t border-gray-200 bg-white px-4 py-3">
          <div className="mx-auto flex max-w-6xl items-center justify-between">
            <Button onClick={handleBack} disabled={step === 0}>
              <ChevronLeftIcon className="size-4" />
              Back
            </Button>

            <span className="text-sm text-gray-500">
              {step === 0 &&
                csvParticipants.length > 0 &&
                `${csvParticipants.length} participants · ${sessionModerators.length} moderators`}
              {step === 1 &&
                locationConfigs.length > 0 &&
                `${locationConfigs.length} location${locationConfigs.length !== 1 ? 's' : ''} configured`}
            </span>

            {step < 2 && (
              <Button onClick={handleNext} disabled={!canProceed}>
                {step === 1 ? 'Generate Plan' : 'Next'}
                <ChevronRightIcon className="size-4" />
              </Button>
            )}
            {step === 2 && <div />}
          </div>
        </div>
      </div>
    </>
  );
}
