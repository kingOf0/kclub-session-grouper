import { useEffect, useMemo, useReducer, useState } from 'react';
import { ChevronRightIcon, ChevronLeftIcon, Trash2Icon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Step1Participants } from './components/steps/Step1Participants';
import { Step2Config } from './components/steps/Step2Config';
import { PlanView } from './components/plan/PlanView';
import { PrintView } from './components/PrintView';
import { ConfirmDialog } from './components/shared/ConfirmDialog';
import { ParticipantManagerDialog } from './components/manage/ParticipantManagerDialog';
import { LocationManagerDialog } from './components/manage/LocationManagerDialog';
import { generateGroups } from './lib/algorithm';
import { storage } from './lib/storage';
import {
  initState,
  isPlanStale,
  reducer,
  selectSessionModerators,
  selectSessionParticipants,
  type Step,
} from './state/appState';
import { cn } from 'cn';

const STEPS = ['Participants', 'Locations', 'Plan'] as const;

function isTypingTarget(t: EventTarget | null): boolean {
  if (!(t instanceof HTMLElement)) return false;
  return t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName);
}

export default function App() {
  const [state, dispatch] = useReducer(reducer, undefined, initState);
  const [confirmClear, setConfirmClear] = useState(false);
  const [peopleOpen, setPeopleOpen] = useState(false);
  const [locationsOpen, setLocationsOpen] = useState(false);

  const {
    step,
    csvParticipants,
    markedModeratorIds,
    extraModerators,
    locationConfigs,
    groups,
    unassigned,
    planGenerated,
    planInputsKey,
    savedModerators,
    savedLocations,
    past,
  } = state;

  // ─── Persistence ───────────────────────────────────────────────────────────
  useEffect(() => {
    storage.setSession({
      csvParticipants,
      markedModeratorIds,
      extraModerators,
      locationConfigs,
      groups,
      unassigned,
      step,
      planGenerated,
      planInputsKey,
    });
  }, [csvParticipants, markedModeratorIds, extraModerators, locationConfigs, groups, unassigned, step, planGenerated, planInputsKey]);

  useEffect(() => storage.setModerators(savedModerators), [savedModerators]);
  useEffect(() => storage.setLocations(savedLocations), [savedLocations]);

  // ─── Undo shortcut ─────────────────────────────────────────────────────────
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && !isTypingTarget(e.target)) {
        e.preventDefault();
        dispatch({ type: 'UNDO' });
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // ─── Derived ───────────────────────────────────────────────────────────────
  const markedSet = useMemo(() => new Set(markedModeratorIds), [markedModeratorIds]);
  const sessionModerators = useMemo(() => selectSessionModerators(state), [state]);
  const sessionParticipants = useMemo(() => selectSessionParticipants(state), [state]);
  const stale = useMemo(() => isPlanStale(state), [state]);

  const allPeople = useMemo(() => {
    const csvIds = new Set(csvParticipants.map(p => p.id));
    return [...csvParticipants, ...extraModerators.filter(m => !csvIds.has(m.id))];
  }, [csvParticipants, extraModerators]);
  const moderatorIdSet = useMemo(() => new Set(sessionModerators.map(m => m.id)), [sessionModerators]);

  const placement = useMemo(() => {
    const map = new Map<string, string>();
    for (const g of groups) {
      const locName = savedLocations.find(l => l.id === g.locationId)?.name ?? '?';
      const label = `${locName} · Grup ${g.number}`;
      g.memberIds.forEach(id => map.set(id, label));
      if (g.moderatorId) map.set(g.moderatorId, `${label} (moderator)`);
    }
    return map;
  }, [groups, savedLocations]);

  // ─── Handlers ──────────────────────────────────────────────────────────────
  function runGenerate() {
    const result = generateGroups(sessionParticipants, sessionModerators, locationConfigs);
    dispatch({
      type: 'SET_PLAN',
      plan: { groups: result.groups, unassigned: result.unassigned.map(p => p.id) },
      generated: true,
    });
  }

  function goTo(s: Step) {
    dispatch({ type: 'SET_STEP', step: s });
  }

  function handleNext() {
    // Only generate the first time; afterwards keep manual edits (a banner offers regenerate).
    if (step === 1 && !planGenerated) runGenerate();
    goTo(Math.min(2, step + 1) as Step);
  }

  function handleBack() {
    goTo(Math.max(0, step - 1) as Step);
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

      <ConfirmDialog
        open={confirmClear}
        title="Clear all session data?"
        description="Participants, locations and the plan will be cleared. Saved moderators and locations are kept. You can undo this."
        confirmLabel="Clear all"
        destructive
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => {
          dispatch({ type: 'CLEAR_ALL' });
          setConfirmClear(false);
        }}
      />

      <ParticipantManagerDialog
        open={peopleOpen}
        onOpenChange={setPeopleOpen}
        people={allPeople}
        moderatorIds={moderatorIdSet}
        placement={placement}
        onAdd={(participant, asModerator) => dispatch({ type: 'ADD_PARTICIPANT', participant, asModerator })}
        onUpdate={participant => dispatch({ type: 'UPDATE_PARTICIPANT', participant })}
        onRemove={id => dispatch({ type: 'REMOVE_PARTICIPANT', id })}
        onToggleModerator={id => dispatch({ type: 'TOGGLE_MODERATOR', id })}
      />

      <LocationManagerDialog
        open={locationsOpen}
        onOpenChange={setLocationsOpen}
        locationConfigs={locationConfigs}
        savedLocations={savedLocations}
        plan={{ groups, unassigned }}
        onAdd={(location, levels, maxGroupSize) =>
          dispatch({ type: 'ADD_LOCATION', location, levels, maxGroupSize })
        }
        onRemove={locationId => dispatch({ type: 'REMOVE_LOCATION', locationId })}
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
                    onClick={() => setConfirmClear(true)}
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
                    {i < STEPS.length - 1 && <ChevronRightIcon className="size-3 text-gray-300" />}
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
              markedModeratorIds={markedSet}
              savedModerators={savedModerators}
              extraModerators={extraModerators}
              onCSVLoad={(participants, autoMarked) =>
                dispatch({ type: 'LOAD_CSV', participants, autoMarked: Array.from(autoMarked) })
              }
              onEditParticipantName={(id, name) => {
                const p = allPeople.find(x => x.id === id);
                if (p && name.trim()) dispatch({ type: 'UPDATE_PARTICIPANT', participant: { ...p, name: name.trim() } });
              }}
              onToggleModerator={id => dispatch({ type: 'TOGGLE_MODERATOR', id })}
              onAddExtraModerator={(moderator, save) => dispatch({ type: 'ADD_EXTRA_MODERATOR', moderator, save })}
              onRemoveExtraModerator={id => dispatch({ type: 'REMOVE_PARTICIPANT', id })}
              onAddParticipant={participant => dispatch({ type: 'ADD_PARTICIPANT', participant })}
              onRemoveParticipant={id => dispatch({ type: 'REMOVE_PARTICIPANT', id })}
            />
          )}

          {step === 1 && (
            <Step2Config
              locationConfigs={locationConfigs}
              savedLocations={savedLocations}
              sessionModerators={sessionModerators}
              onAddLocation={location => dispatch({ type: 'ADD_LOCATION', location })}
              onUpdateConfig={config => dispatch({ type: 'UPDATE_LOCATION_CONFIG', config })}
              onRemoveConfig={locationId => dispatch({ type: 'REMOVE_LOCATION', locationId })}
              onDeleteSavedLocation={id => dispatch({ type: 'DELETE_SAVED_LOCATION', id })}
              onUpdateSavedLocation={location => dispatch({ type: 'UPDATE_SAVED_LOCATION', location })}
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
              stale={stale}
              canUndo={past.length > 0}
              onPlanChange={plan => dispatch({ type: 'SET_PLAN', plan })}
              onRegenerate={runGenerate}
              onUndo={() => dispatch({ type: 'UNDO' })}
              onPrint={() => window.print()}
              onManagePeople={() => setPeopleOpen(true)}
              onManageLocations={() => setLocationsOpen(true)}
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
                {step === 1 ? (planGenerated ? 'View Plan' : 'Generate Plan') : 'Next'}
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
