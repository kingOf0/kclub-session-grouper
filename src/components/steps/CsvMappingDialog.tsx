import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  EMPTY_MAPPING,
  buildParticipants,
  normalizeAge,
  normalizeLevel,
  readCSV,
} from '../../lib/csv';
import { storage } from '../../lib/storage';
import type { ColumnMapping, CsvField, Participant } from '../../types';
import { cn } from 'cn';

const FIELDS: { key: CsvField; label: string; required: boolean }[] = [
  { key: 'name', label: 'Name', required: true },
  { key: 'level', label: 'Level', required: true },
  { key: 'gender', label: 'Gender', required: false },
  { key: 'age', label: 'Age', required: false },
];

const NONE = 'none';
const PREVIEW_ROWS = 5;

interface Props {
  text: string;
  fileName: string;
  onCancel: () => void;
  onImport: (participants: Participant[], errors: string[]) => void;
}

function sameHeaders(a: string[], b: string[]) {
  return a.length === b.length && a.every((h, i) => h === b[i]);
}

function initialState(text: string): { hasHeader: boolean; mapping: ColumnMapping } {
  const saved = storage.getCsvMapping();
  if (saved) {
    const raw = readCSV(text, saved.hasHeader);
    if (sameHeaders(raw.headers, saved.headers)) {
      return { hasHeader: saved.hasHeader, mapping: saved.mapping };
    }
  }
  return { hasHeader: true, mapping: EMPTY_MAPPING };
}

export function CsvMappingDialog({ text, fileName, onCancel, onImport }: Props) {
  const [init] = useState(() => initialState(text));
  const [hasHeader, setHasHeader] = useState(init.hasHeader);
  const [mapping, setMapping] = useState<ColumnMapping>(init.mapping);

  const raw = useMemo(() => readCSV(text, hasHeader), [text, hasHeader]);
  const result = useMemo(() => buildParticipants(raw, mapping), [raw, mapping]);
  const ready = mapping.name !== null && mapping.level !== null;

  const columnItems = useMemo(
    () => [
      { value: NONE, label: '— none —' },
      ...raw.headers.map((h, i) => ({ value: String(i), label: h })),
    ],
    [raw.headers],
  );

  function setField(field: CsvField, value: string | null) {
    setMapping(prev => ({
      ...prev,
      [field]: value === null || value === NONE ? null : Number(value),
    }));
  }

  function handleHeaderToggle(checked: boolean) {
    setHasHeader(checked);
    // Column count may change; drop indices that no longer exist.
    const next = readCSV(text, checked);
    setMapping(prev => {
      const m = { ...prev };
      for (const f of FIELDS) {
        const idx = m[f.key];
        if (idx !== null && idx >= next.headers.length) m[f.key] = null;
      }
      return m;
    });
  }

  function handleImport() {
    storage.setCsvMapping({ headers: raw.headers, hasHeader, mapping });
    onImport(result.participants, result.errors);
  }

  const usedBy = new Map<number, CsvField>();
  for (const f of FIELDS) {
    const idx = mapping[f.key];
    if (idx !== null) usedBy.set(idx, f.key);
  }

  const previewRows = raw.rows.slice(0, PREVIEW_ROWS);
  const mappedFields = FIELDS.filter(f => mapping[f.key] !== null);
  const skipped = raw.rows.length - result.participants.length;

  function isInvalid(field: CsvField, value: string | undefined) {
    if (field === 'name') return !value;
    if (field === 'level') return normalizeLevel(value) === null;
    if (field === 'age') return normalizeAge(value) === null;
    return false;
  }

  return (
    <Dialog open onOpenChange={open => !open && onCancel()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Map CSV columns</DialogTitle>
          <DialogDescription>
            {fileName} · {raw.rows.length} row{raw.rows.length === 1 ? '' : 's'}
          </DialogDescription>
        </DialogHeader>

        <label className="flex items-center gap-2 text-sm text-gray-700">
          <Checkbox checked={hasHeader} onCheckedChange={handleHeaderToggle} />
          First row is header
        </label>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {FIELDS.map(f => {
            const current = mapping[f.key];
            return (
              <div key={f.key}>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  {f.label}
                  {f.required ? <span className="text-red-500"> *</span> : (
                    <span className="font-normal text-gray-400"> (optional)</span>
                  )}
                </label>
                <Select
                  items={columnItems}
                  value={current === null ? NONE : String(current)}
                  onValueChange={v => setField(f.key, v as string | null)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {columnItems.map(item => {
                      const owner =
                        item.value === NONE ? undefined : usedBy.get(Number(item.value));
                      return (
                        <SelectItem
                          key={item.value}
                          value={item.value}
                          disabled={owner !== undefined && owner !== f.key}
                        >
                          {item.label}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
            );
          })}
        </div>

        {mappedFields.length > 0 && previewRows.length > 0 && (
          <div className="overflow-x-auto rounded-lg border border-gray-200">
            <table className="w-full text-xs">
              <thead className="bg-gray-50">
                <tr>
                  {mappedFields.map(f => (
                    <th key={f.key} className="px-2 py-1.5 text-left font-medium text-gray-600">
                      {f.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {previewRows.map((row, i) => (
                  <tr key={i}>
                    {mappedFields.map(f => {
                      const value = row[mapping[f.key]!]?.trim();
                      const bad = isInvalid(f.key, value);
                      return (
                        <td
                          key={f.key}
                          className={cn('px-2 py-1.5', bad && 'bg-red-50 text-red-700')}
                        >
                          {value || <span className="text-gray-300">—</span>}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-gray-500">
            {ready ? (
              <>
                <span className="font-medium text-gray-800">{result.participants.length} valid</span>
                {skipped > 0 && <> · {skipped} skipped</>}
              </>
            ) : (
              'Select Name and Level columns to continue'
            )}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onCancel}>
              Cancel
            </Button>
            <Button onClick={handleImport} disabled={!ready || result.participants.length === 0}>
              Import
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
