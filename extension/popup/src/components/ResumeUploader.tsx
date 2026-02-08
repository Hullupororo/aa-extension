import type { ParsedResume } from '../../../shared/types';

interface ResumeUploaderProps {
  resume: ParsedResume | null;
  isLoading: boolean;
  onUpload: (file: File) => void;
}

export function ResumeUploader({ resume, isLoading, onUpload }: ResumeUploaderProps) {
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onUpload(file);
    }
  };

  return (
    <div style={styles.container}>
      <label style={styles.label}>Резюме (PDF)</label>

      {resume ? (
        <div style={styles.uploaded}>
          <span style={styles.fileName}>{resume.fileName}</span>
          <label style={styles.changeButton}>
            {isLoading ? 'Загрузка...' : 'Изменить'}
            <input type="file" accept=".pdf" onChange={handleFileChange} disabled={isLoading} style={styles.hiddenInput} />
          </label>
        </div>
      ) : (
        <label style={styles.uploadButton}>
          {isLoading ? 'Загрузка...' : 'Выбрать файл'}
          <input
            type="file"
            accept=".pdf"
            onChange={handleFileChange}
            disabled={isLoading}
            style={styles.hiddenInput}
          />
        </label>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: { display: 'flex', flexDirection: 'column', gap: '8px' },
  label: { fontSize: '14px', fontWeight: 500 },
  uploaded: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  fileName: { fontSize: '13px', color: '#333' },
  changeButton: { fontSize: '12px', color: '#0066cc', cursor: 'pointer' },
  uploadButton: {
    padding: '12px',
    border: '2px dashed #ccc',
    borderRadius: '8px',
    textAlign: 'center',
    cursor: 'pointer',
    fontSize: '14px',
  },
  hiddenInput: { display: 'none' },
};
