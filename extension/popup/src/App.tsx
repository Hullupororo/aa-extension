import { useAutomation } from './hooks/useAutomation';
import { useResume } from './hooks/useResume';
import { ResumeUploader } from './components/ResumeUploader';
import { SiteSelector } from './components/SiteSelector';
import { ControlButtons } from './components/ControlButtons';
import { StatusPanel } from './components/StatusPanel';

export function App() {
  const { resume, isLoading: resumeLoading, uploadResume } = useResume();
  const automation = useAutomation();

  const canStart = resume !== null && automation.state.status === 'idle';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <h1 style={{ margin: 0, fontSize: '18px' }}>HH Auto Apply</h1>

      <ResumeUploader
        resume={resume}
        isLoading={resumeLoading}
        onUpload={uploadResume}
      />

      <SiteSelector />

      <ControlButtons
        status={automation.state.status}
        canStart={canStart}
        onStart={automation.start}
        onStop={automation.stop}
        onPause={automation.pause}
        onResume={automation.resume}
      />

      <StatusPanel state={automation.state} />
    </div>
  );
}
