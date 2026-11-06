import { LEVEL_DISPLAY } from '../types';
import type { Group, Location, LocationConfig, Moderator, Participant } from '../types';

interface Props {
  groups: Group[];
  locationConfigs: LocationConfig[];
  savedLocations: Location[];
  participants: Participant[];
  sessionModerators: Moderator[];
}

function levelRangeLabel(levels: string[]): string {
  const sorted = levels.slice().sort();
  const parts: string[] = [];
  if (sorted.some(l => l.startsWith('a'))) parts.push('A Seviyesi');
  if (sorted.some(l => l.startsWith('b'))) parts.push('B Seviyesi');
  if (sorted.some(l => l.startsWith('c'))) parts.push('C Seviyesi');
  return parts.join(' · ') || sorted.map(l => l.toUpperCase()).join(', ');
}

function today(): string {
  return new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
}

export function PrintView({
  groups,
  locationConfigs,
  savedLocations,
  participants,
  sessionModerators,
}: Props) {
  const totalParticipants = participants.length;
  const totalGroups = groups.length;

  return (
    <div className="hidden print:block">
      <style>{`
        @media print {
          @page { margin: 2.2cm 2.5cm; }
          body { font-family: 'Inter Variable', sans-serif; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      `}</style>

      {/* Header */}
      <div className="mb-8 pb-5" style={{ borderBottom: '3px solid #2563eb' }}>
        <div className="flex items-start justify-between">
          <div>
            <h1 style={{ fontSize: '22px', fontWeight: 800, color: '#111827', letterSpacing: '-0.02em', margin: 0 }}>
              Samsun Speaking Club
            </h1>
            <p style={{ fontSize: '13px', color: '#6b7280', marginTop: '2px', fontWeight: 500 }}>
              Grup Dağılım Listesi
            </p>
          </div>
          <div style={{ textAlign: 'right', fontSize: '12px', color: '#9ca3af' }}>
            <div style={{ fontWeight: 600, color: '#374151' }}>{today()}</div>
            <div style={{ marginTop: '2px' }}>{totalParticipants} katılımcı · {totalGroups} grup</div>
          </div>
        </div>
      </div>

      {/* Location sections */}
      {locationConfigs.map((config, idx) => {
        const loc = savedLocations.find(l => l.id === config.locationId);
        if (!loc) return null;
        const locationGroups = groups
          .filter(g => g.locationId === config.locationId)
          .sort((a, b) => a.number - b.number);
        if (locationGroups.length === 0) return null;

        return (
          <div key={config.locationId} style={{ marginBottom: '32px', pageBreakInside: 'avoid' }}>
            {/* Location header */}
            <div style={{ borderLeft: '4px solid #2563eb', paddingLeft: '12px', marginBottom: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                <h2 style={{ fontSize: '15px', fontWeight: 700, color: '#1e40af', margin: 0 }}>
                  {idx + 1}. {loc.name.toUpperCase()}
                </h2>
                <span style={{ fontSize: '12px', color: '#6b7280', fontWeight: 500 }}>
                  {levelRangeLabel(config.levels)}
                </span>
              </div>
              {loc.mapsUrl && (
                <div style={{ marginTop: '3px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <span style={{ fontSize: '11px', color: '#6b7280' }}>📍</span>
                  <a
                    href={loc.mapsUrl}
                    style={{ fontSize: '11px', color: '#2563eb', textDecoration: 'underline', wordBreak: 'break-all' }}
                  >
                    {loc.mapsUrl}
                  </a>
                </div>
              )}
            </div>

            {/* Groups grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' }}>
              {locationGroups.map(group => {
                const moderator = group.moderatorId
                  ? sessionModerators.find(m => m.id === group.moderatorId)
                  : null;
                const members = group.memberIds
                  .map(id => participants.find(p => p.id === id))
                  .filter(Boolean) as Participant[];

                return (
                  <div
                    key={group.id}
                    style={{
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                      overflow: 'hidden',
                      pageBreakInside: 'avoid',
                    }}
                  >
                    {/* Group title bar */}
                    <div style={{ background: '#eff6ff', borderBottom: '1px solid #dbeafe', padding: '8px 12px' }}>
                      <span style={{ fontWeight: 700, fontSize: '13px', color: '#1e40af' }}>
                        Grup {group.number}
                      </span>
                      <span style={{ fontSize: '12px', color: '#6b7280', marginLeft: '6px' }}>
                        {members.length} kişi
                      </span>
                    </div>

                    <div style={{ padding: '10px 12px' }}>
                      {/* Moderator */}
                      {moderator ? (
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          marginBottom: '8px',
                          paddingBottom: '8px',
                          borderBottom: '1px dashed #e5e7eb',
                        }}>
                          <span style={{ fontSize: '11px', color: '#9ca3af' }}>MOD</span>
                          <span style={{ fontSize: '13px', fontWeight: 600, color: '#111827' }}>
                            {moderator.name}
                          </span>
                          <span style={{
                            fontSize: '10px',
                            fontWeight: 700,
                            color: '#1d4ed8',
                            background: '#dbeafe',
                            borderRadius: '4px',
                            padding: '1px 5px',
                          }}>
                            {LEVEL_DISPLAY[moderator.level]}
                          </span>
                        </div>
                      ) : (
                        <div style={{ fontSize: '11px', color: '#d1d5db', fontStyle: 'italic', marginBottom: '8px', paddingBottom: '8px', borderBottom: '1px dashed #e5e7eb' }}>
                          Moderatör atanmadı
                        </div>
                      )}

                      {/* Members */}
                      <ol style={{ margin: 0, padding: 0, listStyle: 'none' }}>
                        {members.map((p, i) => (
                          <li
                            key={p.id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '3px 0',
                              borderBottom: i < members.length - 1 ? '1px solid #f3f4f6' : 'none',
                            }}
                          >
                            <span style={{ fontSize: '12px', color: '#374151' }}>
                              <span style={{ color: '#d1d5db', marginRight: '6px', fontWeight: 500 }}>{i + 1}.</span>
                              {p.name}
                            </span>
                            <span style={{
                              fontSize: '10px',
                              fontWeight: 700,
                              color: '#374151',
                              background: '#f3f4f6',
                              borderRadius: '4px',
                              padding: '1px 5px',
                            }}>
                              {LEVEL_DISPLAY[p.level]}
                            </span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}

      {/* Footer */}
      <div style={{ marginTop: '40px', borderTop: '1px solid #e5e7eb', paddingTop: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: '10px', color: '#9ca3af' }}>Samsun Speaking Club — Grup Dağılım Listesi</span>
        <span style={{ fontSize: '10px', color: '#9ca3af' }}>{today()}</span>
      </div>
    </div>
  );
}
