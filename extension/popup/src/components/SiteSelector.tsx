export function SiteSelector() {
  return (
    <div style={styles.container}>
      <label style={styles.label}>Сайт</label>
      <select style={styles.select} defaultValue="hh">
        <option value="hh">HeadHunter (hh.ru)</option>
      </select>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: { display: 'flex', flexDirection: 'column', gap: '8px' },
  label: { fontSize: '14px', fontWeight: 500 },
  select: {
    padding: '10px 12px',
    fontSize: '14px',
    borderRadius: '6px',
    border: '1px solid #ccc',
    backgroundColor: '#fff',
  },
};
