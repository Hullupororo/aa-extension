import type { AutomationState } from '../../../shared/types';

interface StatusPanelProps {
  state: AutomationState;
}

export function StatusPanel({ state }: StatusPanelProps) {
  const statusLabels: Record<string, string> = {
    idle: 'Готов к работе',
    running: 'Работает',
    paused: 'Приостановлено',
    error: 'Ошибка',
  };

  return (
    <div style={styles.container}>
      <div style={styles.statusRow}>
        <span>Статус:</span>
        <span style={getStatusStyle(state.status)}>{statusLabels[state.status]}</span>
      </div>

      {state.currentVacancy && (
        <div style={styles.currentVacancy}>
          <span style={styles.label}>Текущая вакансия:</span>
          <span>{state.currentVacancy.title}</span>
        </div>
      )}

      <div style={styles.stats}>
        <StatItem label="Обработано" value={state.processedCount} />
        <StatItem label="Отклики" value={state.appliedCount} color="#28a745" />
        <StatItem label="Пропущено" value={state.skippedCount} color="#6c757d" />
      </div>

      {state.errorMessage && (
        <div style={styles.error}>{state.errorMessage}</div>
      )}
    </div>
  );
}

function StatItem({ label, value, color }: { label: string; value: number; color?: string }) {
  return (
    <div style={styles.statItem}>
      <span style={styles.statValue}>{value}</span>
      <span style={{ ...styles.statLabel, color }}>{label}</span>
    </div>
  );
}

function getStatusStyle(status: string): React.CSSProperties {
  const colors: Record<string, string> = {
    idle: '#6c757d',
    running: '#28a745',
    paused: '#ffc107',
    error: '#dc3545',
  };
  return { fontWeight: 600, color: colors[status] };
}

const styles: Record<string, React.CSSProperties> = {
  container: { display: 'flex', flexDirection: 'column', gap: '12px' },
  statusRow: { display: 'flex', justifyContent: 'space-between', fontSize: '14px' },
  currentVacancy: { fontSize: '13px', color: '#666' },
  label: { display: 'block', marginBottom: '4px' },
  stats: { display: 'flex', justifyContent: 'space-around', padding: '12px 0' },
  statItem: { textAlign: 'center' },
  statValue: { display: 'block', fontSize: '24px', fontWeight: 600 },
  statLabel: { fontSize: '12px', color: '#666' },
  error: { padding: '8px', backgroundColor: '#f8d7da', borderRadius: '4px', fontSize: '13px', color: '#721c24' },
};
