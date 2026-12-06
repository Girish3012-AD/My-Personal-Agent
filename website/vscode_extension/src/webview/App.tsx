import React, { useEffect, useState } from 'react';
import { ProjectContext } from './components/ProjectContext';
import { WorkflowTracker } from './components/WorkflowTracker';
import { MasteryDashboard } from '../../../../applications/learn_os/ui/MasteryDashboard';
import { PathGeneratorView } from '../../../../applications/learn_os/ui/PathGeneratorView';
import { InteractivePractice } from '../../../../applications/learn_os/ui/InteractivePractice';
import { ArchitectureViewer } from '../../../../applications/engineer_os/ui/ArchitectureViewer';
import { CodeReviewPanel } from '../../../../applications/engineer_os/ui/CodeReviewPanel';
import { DevOpsTracker } from '../../../../applications/engineer_os/ui/DevOpsTracker';
import { ResearchDashboard } from '../../../../applications/research_os/ui/ResearchDashboard';
import { ComparativeView } from '../../../../applications/research_os/ui/ComparativeView';
import { EvidenceTracker } from '../../../../applications/research_os/ui/EvidenceTracker';
import { InterviewSimulator } from '../../../../applications/career_os/ui/InterviewSimulator';
import { ResumeDashboard } from '../../../../applications/career_os/ui/ResumeDashboard';
import { LeanCanvasView } from '../../../../applications/startup_os/ui/LeanCanvasView';
import { MVPTracker } from '../../../../applications/startup_os/ui/MVPTracker';

declare global {
  interface Window {
    acquireVsCodeApi: () => any;
  }
}

const vscode = typeof window !== 'undefined' && window.acquireVsCodeApi ? window.acquireVsCodeApi() : null;

export const App = () => {
  const [streamData, setStreamData] = useState<any[]>([]);
  const [activeOs, setActiveOs] = useState<'learn' | 'engineer' | 'research' | 'career' | 'startup'>('learn');

  useEffect(() => {
    const handleMessage = (event: any) => {
      const message = event.data;
      if (message.type === 'AIOS_STREAM_OUTPUT') {
        setStreamData(prev => [...prev, message.payload]);
      }
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('message', handleMessage);
      return () => window.removeEventListener('message', handleMessage);
    }
  }, []);

  const triggerAnalyze = () => {
    if (vscode) {
      vscode.postMessage({ type: 'AIOS_EXECUTE_TASK', payload: { command: 'Analyze' } });
    }
  };

  return (
    <div className="aios-container">
      <h1>AI-OS Webview</h1>
      <button onClick={triggerAnalyze}>Trigger Analysis</button>
      <ProjectContext />
      <WorkflowTracker />

      <div className="os-switcher">
        <button onClick={() => setActiveOs('learn')}>LearnOS</button>
        <button onClick={() => setActiveOs('engineer')}>EngineerOS</button>
        <button onClick={() => setActiveOs('research')}>ResearchOS</button>
        <button onClick={() => setActiveOs('career')}>CareerOS</button>
        <button onClick={() => setActiveOs('startup')}>StartupOS</button>
      </div>

      {activeOs === 'learn' && (
        <section className="os-panel">
          <MasteryDashboard profile={{ nodes: [{ id: 'Arrays', completed: true }, { id: 'Graphs', completed: false }] }} />
          <PathGeneratorView onGenerate={(objective) => vscode?.postMessage({ type: 'AIOS_EXECUTE_TASK', payload: { objective } })} />
          <InteractivePractice />
        </section>
      )}

      {activeOs === 'engineer' && (
        <section className="os-panel">
          <ArchitectureViewer architecture={{ nodes: ['Microservices', 'API Gateway', 'Database'] }} />
          <CodeReviewPanel findings={[{ id: 'SEC-001', severity: 'High', message: 'Unparameterized SQL query detected' }]} />
          <DevOpsTracker status={{ cicd: 'GitHub Actions Passing', security: 'Audited', ready: true }} />
        </section>
      )}

      {activeOs === 'research' && (
        <section className="os-panel">
          <ResearchDashboard papers={[{ title: 'Optimizing Graph Layouts', author: 'AI-OS Research', metadata: 'DOI: 10.1145/3586.3587' }]} />
          <ComparativeView matrix={{ results: [{ model: 'AIOS-GraphNet-v2', accuracy: '96.4%', latency: '180ms' }] }} />
          <EvidenceTracker evidences={[{ source: 'Graph Layouts Benchmark', link: '#dsa', isValid: true }]} />
        </section>
      )}

      {activeOs === 'career' && (
        <section className="os-panel">
          <ResumeDashboard vaultData={{ projects: [{ name: 'AI-OS Runtime', keywords: ['TypeScript', 'Node.js', 'WebSockets'] }] }} />
          <InterviewSimulator feedback="Strong STAR format and clear technical ownership." />
        </section>
      )}

      {activeOs === 'startup' && (
        <section className="os-panel">
          <LeanCanvasView playbook={{ nodes: [{ id: 'Lean_Canvas', description: '1-page business plan template that helps you deconstruct your idea into its key assumptions.' }] }} />
          <MVPTracker tasks={[{ feature: 'Kernel & BridgeProxy', status: 'Done' }, { feature: '5-OS Unified Control Center', status: 'Done' }]} />
        </section>
      )}

      <div className="stream-output">
        <h3>Stream Output:</h3>
        {streamData.map((d, i) => <div key={i}>{JSON.stringify(d)}</div>)}
      </div>
    </div>
  );
};

export default App;
