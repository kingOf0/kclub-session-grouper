import { Input } from '@/components/ui/input';
import { LevelPicker } from './LevelPicker';
import type { PersonDraft } from '../../lib/person';

interface Props {
  value: PersonDraft;
  onChange: (d: PersonDraft) => void;
  onSubmit?: () => void;
  namePlaceholder?: string;
  autoFocus?: boolean;
}

/** Name / level / gender / age fields shared by every add & edit person form. */
export function PersonForm({ value, onChange, onSubmit, namePlaceholder = 'Name', autoFocus }: Props) {
  const set = <K extends keyof PersonDraft>(k: K, v: PersonDraft[K]) => onChange({ ...value, [k]: v });

  return (
    <div className="space-y-4">
      <div>
        <label className="mb-1.5 block text-sm font-medium text-gray-700">Name</label>
        <Input
          autoFocus={autoFocus}
          value={value.name}
          onChange={e => set('name', e.target.value)}
          placeholder={namePlaceholder}
          onKeyDown={e => e.key === 'Enter' && onSubmit?.()}
        />
      </div>
      <div>
        <label className="mb-1.5 block text-sm font-medium text-gray-700">Level</label>
        <LevelPicker value={value.level} onChange={l => set('level', l)} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">
            Gender <span className="font-normal text-gray-400">(optional)</span>
          </label>
          <Input value={value.gender} onChange={e => set('gender', e.target.value)} placeholder="Gender" />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">
            Age <span className="font-normal text-gray-400">(optional)</span>
          </label>
          <Input
            type="number"
            min={1}
            value={value.age}
            onChange={e => set('age', e.target.value)}
            placeholder="Age"
          />
        </div>
      </div>
    </div>
  );
}
