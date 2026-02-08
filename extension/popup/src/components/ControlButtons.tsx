import type { AutomationStatus } from '../../../shared/types';

interface ControlButtonsProps {
  status: AutomationStatus;
  canStart: boolean;
  onStart: () => void;
  onStop: () => void;
  onPause: () => void;
  onResume: () => void;
}

export function ControlButtons(props: ControlButtonsProps) {
  const { status, canStart, onStart, onStop, onPause, onResume } = props;

  if (status === 'idle' || status === 'error') {
    return (
      <button onClick={onStart} disabled={!canStart} style={styles.startButton}>
        Начать отклики
      </button>
    );
  }

  return (
    <div style={styles.container}>
      {status === 'running' ? (
        <button onClick={onPause} style={styles.pauseButton}>Пауза</button>
      ) : (
        <button onClick={onResume} style={styles.resumeButton}>Продолжить</button>
      )}
      <button onClick={onStop} style={styles.stopButton}>Остановить</button>
    </div>
  );
}

const baseButton: React.CSSProperties = {
  padding: '12px 16px',
  fontSize: '14px',
  fontWeight: 500,
  borderRadius: '6px',
  border: 'none',
  cursor: 'pointer',
};

const styles: Record<string, React.CSSProperties> = {
  container: { display: 'flex', gap: '8px' },
  startButton: { ...baseButton, backgroundColor: '#28a745', color: '#fff', width: '100%' },
  pauseButton: { ...baseButton, backgroundColor: '#ffc107', color: '#000', flex: 1 },
  resumeButton: { ...baseButton, backgroundColor: '#28a745', color: '#fff', flex: 1 },
  stopButton: { ...baseButton, backgroundColor: '#dc3545', color: '#fff', flex: 1 },
};
