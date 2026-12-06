import http from 'http';
import fs from 'fs';
import path from 'path';
import * as esbuild from 'esbuild';
import { BridgeProxy } from './website/vscode_extension/src/proxy.ts';
import { MemoryService } from './services/memory_service/MemoryService.ts';
import { KnowledgeService } from './services/knowledge_service/KnowledgeService.ts';
import { QualityReviewer } from './applications/engineer_os/QualityReviewer.ts';
import { ArchitecturePlanner } from './applications/engineer_os/ArchitecturePlanner.ts';
import { CodeSynthesizer } from './applications/engineer_os/CodeSynthesizer.ts';
import { DeploymentPlanner } from './applications/engineer_os/DeploymentPlanner.ts';
import { SkillVerifierEngine } from './applications/career_os/SkillVerifierEngine.ts';
import { GapAnalyzerEngine } from './applications/career_os/GapAnalyzerEngine.ts';
import { CareerCoachEngine } from './applications/career_os/CareerCoachEngine.ts';
import { SourceCollector } from './applications/research_os/SourceCollector.ts';
import { EvidenceSynthesizer } from './applications/research_os/EvidenceSynthesizer.ts';
import { ComparativeAnalyzer } from './applications/research_os/ComparativeAnalyzer.ts';
import { IdeaValidator } from './applications/startup_os/IdeaValidator.ts';
import { MVPPlanner } from './applications/startup_os/MVPPlanner.ts';
import { PitchDeckGenerator } from './applications/startup_os/PitchDeckGenerator.ts';
import { CurriculumGenerator } from './applications/learn_os/engines/CurriculumGenerator.js';
import { ConceptTeacher } from './applications/learn_os/engines/ConceptTeacher.js';
import { PracticeSynthesizer } from './applications/learn_os/engines/PracticeSynthesizer.js';
import { MasteryAssessor } from './applications/learn_os/engines/MasteryAssessor.js';
import { ProfileManager, SessionTracker, ProjectVault, RetrievalEngine } from './services/memory/index.js';
import { ConceptGraph, PatternLibrary, MentalModelVault, ReferenceAPI } from './services/knowledge/index.js';
import {
  InputProcessor,
  IntentAnalyzer,
  ContextManager,
  ReasoningManager,
  PlanningManager,
  ExecutionCoordinator,
  ValidationManager
} from './kernel/index.js';

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

// Core Services
const memory = new MemoryService();
const knowledge = new KnowledgeService();

// Kernel Pipeline
const inputProcessor = new InputProcessor();
const intentAnalyzer = new IntentAnalyzer();
const contextManager = new ContextManager();
const reasoningManager = new ReasoningManager();
const planningManager = new PlanningManager();
const executionCoordinator = new ExecutionCoordinator();
const validationManager = new ValidationManager();

// LearnOS Engines
const learnMemoryAdapter = {
  profileManager: new ProfileManager(),
  sessionTracker: new SessionTracker(),
  projectVault: new ProjectVault(),
  retrievalEngine: new RetrievalEngine()
};
const learnKnowledgeAdapter = {
  conceptGraph: new ConceptGraph(),
  patternLibrary: new PatternLibrary(),
  mentalModelVault: new MentalModelVault(),
  referenceAPI: new ReferenceAPI()
};
const curriculumGenerator = new CurriculumGenerator({
  memoryService: learnMemoryAdapter,
  knowledgeService: learnKnowledgeAdapter
});
const conceptTeacher = new ConceptTeacher({ knowledgeService: learnKnowledgeAdapter });
const practiceSynthesizer = new PracticeSynthesizer({ memoryService: learnMemoryAdapter });
const masteryAssessor = new MasteryAssessor({ memoryService: learnMemoryAdapter });

// EngineerOS Engines
const qualityReviewer = new QualityReviewer();
const architecturePlanner = new ArchitecturePlanner();
const codeSynthesizer = new CodeSynthesizer();
const deploymentPlanner = new DeploymentPlanner();

// ResearchOS Engines
const sourceCollector = new SourceCollector();
const evidenceSynthesizer = new EvidenceSynthesizer();
const comparativeAnalyzer = new ComparativeAnalyzer();

// CareerOS Engines
const skillVerifier = new SkillVerifierEngine();
const gapAnalyzer = new GapAnalyzerEngine();
const careerCoach = new CareerCoachEngine();

// StartupOS Engines
const ideaValidator = new IdeaValidator();
const mvpPlanner = new MVPPlanner();
const pitchDeckGenerator = new PitchDeckGenerator();

function listDomains() {
  const domainsDir = path.resolve('./domains');
  if (!fs.existsSync(domainsDir)) return [];
  return fs
    .readdirSync(domainsDir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => f.replace(/\.json$/, ''));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 1024) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  if (req.method === 'GET' && url.pathname === '/health') {
    return sendJson(res, 200, {
      status: 'ok',
      service: 'ai-os',
      port: PORT,
      subsystems: ['Kernel', 'LearnOS', 'EngineerOS', 'ResearchOS', 'CareerOS', 'StartupOS', 'BridgeProxy']
    });
  }

  if (req.method === 'GET' && url.pathname === '/api/domains') {
    return sendJson(res, 200, { domains: listDomains() });
  }

  if (req.method === 'GET' && url.pathname.startsWith('/api/domains/')) {
    const domainName = path.basename(url.pathname.replace('/api/domains/', ''));
    try {
      const data = knowledge.queryNode(domainName);
      return sendJson(res, 200, data);
    } catch {
      return sendJson(res, 404, { error: `Domain '${domainName}' not found` });
    }
  }

  // Kernel Cognitive Pipeline
  if (req.method === 'POST' && url.pathname === '/api/intent') {
    try {
      const body = await readJsonBody(req);
      const input = typeof body.input === 'string' ? body.input : '';
      const frame = await inputProcessor.process(input, { source: 'http_api' });
      const intent = await intentAnalyzer.analyze(frame);
      const context = await contextManager.getContext('dashboard_session');
      const reasoning = await reasoningManager.reason(intent.goals[0], context);
      const plan = await planningManager.generatePlan(reasoning);
      const execution = await executionCoordinator.executePlan(plan);
      const validation = await validationManager.validate(intent.goals[0], execution);
      await memory.WriteMemory('last_kernel_run', { intent: intent.primaryIntent, planId: plan.planId }, 3600000);
      return sendJson(res, 200, { frame, intent, reasoning, plan, execution, validation });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // LearnOS API
  if (req.method === 'POST' && url.pathname === '/api/learn') {
    try {
      const body = await readJsonBody(req);
      const concept = typeof body.concept === 'string' && body.concept.trim() ? body.concept.trim() : 'Arrays';
      const userId = body.userId || 'learner_01';
      const track = await curriculumGenerator.generateTrack(userId, 'dsa_mastery');
      const lesson = await conceptTeacher.teachConcept(concept);
      const exercise = await practiceSynthesizer.generateExercise(userId, concept);
      const assessment = await masteryAssessor.assess(userId, concept, body.solution || 'function solve() {}', true);
      proxy.streamToUI({ source: 'LearnOS', payload: { concept, newScore: assessment.newScore } });
      return sendJson(res, 200, { track, lesson, exercise, assessment });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // EngineerOS API (Review + Architecture + Synthesis + Deployment)
  if (req.method === 'POST' && url.pathname === '/api/analyze') {
    try {
      const body = await readJsonBody(req);
      const code = typeof body.code === 'string' ? body.code : '';
      const requirements = typeof body.requirements === 'string' ? body.requirements : 'Build a scalable microservice system with auth and caching.';
      const review = qualityReviewer.reviewCode(code);
      const architecture = architecturePlanner.parseRequirements(requirements);
      const synthesized = codeSynthesizer.generateCode(body.moduleName || 'OrderService', architecture.patterns?.[0] || 'Repository');
      const deployment = deploymentPlanner.generateStrategy(body.environment || 'production');
      await memory.WriteMemory('last_code_review', review, 3600000);
      proxy.streamToUI({ source: 'EngineerOS', payload: { complexity: review.complexity, securityVulnerabilities: review.securityVulnerabilities } });
      return sendJson(res, 200, { ...review, architecture, synthesized, deployment });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // ResearchOS API
  if (req.method === 'POST' && url.pathname === '/api/research') {
    try {
      const body = await readJsonBody(req);
      const paperText = typeof body.text === 'string' ? body.text : 'Optimizing Graph Layouts (DOI: 10.1145/3586.3587) achieves 96.4% accuracy on Graphs.';
      const benchmarks = Array.isArray(body.benchmarks) && body.benchmarks.length >= 2
        ? body.benchmarks
        : [
            { name: 'AIOS-GraphNet-v2', score: 96.4 },
            { name: 'Baseline-GNN-v1', score: 89.2 }
          ];
      const extracted = evidenceSynthesizer.extract(paperText);
      const paperRecord = sourceCollector.ingest({
        title: extracted.entities[0]?.title || 'Research Study',
        doi: extracted.entities[0]?.doi,
        implements_concept: extracted.entities[0]?.implements_concept || 'Graphs',
        abstract: paperText
      });
      const comparison = comparativeAnalyzer.analyzeBenchmarks(benchmarks);
      const reasoningPass = await reasoningManager.requestReasoningPass({
        benchmarkName: 'ResearchOS Model Evaluation',
        previousVersion: comparison.matrix[1].name,
        currentVersion: comparison.topModel,
        previousScore: comparison.matrix[1].score,
        currentScore: comparison.matrix[0].score,
        metricUnit: '%',
        deltaPercent: Number(((comparison.scoreDelta / Math.max(1, comparison.matrix[1].score)) * 100).toFixed(2)),
        thresholdReached: comparison.scoreDelta >= 5
      });
      proxy.streamToUI({ source: 'ResearchOS', payload: { topModel: comparison.topModel, scoreDelta: comparison.scoreDelta } });
      return sendJson(res, 200, { paperRecord, extracted, comparison, reasoningPass });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // CareerOS API
  if (req.method === 'POST' && url.pathname === '/api/career') {
    try {
      const body = await readJsonBody(req);
      const resumeText = typeof body.resumeText === 'string'
        ? body.resumeText
        : 'Architected high-throughput Node.js and TypeScript microservices on AWS, reducing p99 API latency by 42%.\nBuilt React observability dashboards and PostgreSQL indexing pipelines for 50k req/s.';
      const requiredSkills = Array.isArray(body.requiredSkills)
        ? body.requiredSkills
        : ['TypeScript', 'Node.js', 'React', 'AWS', 'Kubernetes', 'Kafka', 'System Design'];
      const claims = skillVerifier.extractResumeClaims(resumeText);
      const detectedSkills = Array.from(new Set(claims.map((c) => c.technology).filter((t) => t !== 'General Engineering')));
      const profileSkills = Array.isArray(body.profileSkills) && body.profileSkills.length > 0
        ? body.profileSkills
        : detectedSkills.length > 0
        ? detectedSkills
        : ['TypeScript', 'Node.js', 'React'];
      const matchReport = gapAnalyzer.analyzeDetailedMatch(profileSkills, requiredSkills);
      const learningPath = careerCoach.generateLearningPath(body.targetRole || 'Senior Backend / Platform Engineer', matchReport.missingSkills);
      const sampleEvaluation = body.answerTranscript
        ? skillVerifier.evaluateAnswer(claims[0]?.claimText || 'Built distributed services', matchReport.interviewQuestions[0]?.question || '', body.answerTranscript)
        : null;
      proxy.streamToUI({ source: 'CareerOS', payload: { matchPercent: matchReport.matchPercent, gaps: matchReport.missingSkills } });
      return sendJson(res, 200, { claims, profileSkills, matchReport, learningPath, sampleEvaluation });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // StartupOS API
  if (req.method === 'POST' && url.pathname === '/api/startup') {
    try {
      const body = await readJsonBody(req);
      const idea = typeof body.idea === 'string' && body.idea.trim()
        ? body.idea.trim()
        : 'Autonomous developer workflow & architecture verification platform';
      const validation = ideaValidator.analyzeIdea(idea);
      const mvpTask = mvpPlanner.generateTaskPayload(idea);
      const pitchDeck = pitchDeckGenerator.generateDeck(idea);
      const playbook = knowledge.queryNode('startup_playbook');
      proxy.streamToUI({ source: 'StartupOS', payload: { taskId: mvpTask.taskId, feasibilityScore: validation.feasibilityScore } });
      return sendJson(res, 200, { validation, mvpTask, pitchDeck, playbook });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // Live esbuild bundle of website/vscode_extension/src/webview/App.tsx + all 13 OS UI .tsx components
  if (req.method === 'GET' && url.pathname === '/webview.js') {
    try {
      const mountCode = `
        import React from 'react';
        import { createRoot } from 'react-dom/client';
        import { App } from './website/vscode_extension/src/webview/App.tsx';
        const container = document.getElementById('react-webview-root');
        if (container) {
          createRoot(container).render(React.createElement(App));
        }
      `;
      const result = await esbuild.build({
        stdin: {
          contents: mountCode,
          resolveDir: path.resolve('.'),
          sourcefile: 'webview-entry.tsx',
          loader: 'tsx'
        },
        bundle: true,
        write: false,
        format: 'iife',
        platform: 'browser',
        define: { 'process.env.NODE_ENV': '"production"' }
      });
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      res.end(result.outputFiles[0].text);
      return;
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/javascript; charset=utf-8' });
      res.end(`console.error("Failed to bundle React webview:", ${JSON.stringify(err.message)});`);
      return;
    }
  }

  if (req.method === 'GET' && url.pathname === '/') {
    const domains = listDomains();
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>AI-OS — Artificial Intelligence Operating System</title>
  <style>
    :root { color-scheme: dark; }
    body { font-family: system-ui, -apple-system, sans-serif; max-width: 1120px; margin: 0 auto; padding: 1.5rem 1rem 3rem; background: #090d16; color: #e2e8f0; line-height: 1.5; }
    header { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; border-bottom: 1px solid #1e293b; padding-bottom: 1rem; margin-bottom: 1.25rem; }
    h1 { font-size: 1.5rem; margin: 0; color: #f8fafc; display: flex; align-items: center; gap: 0.65rem; }
    h2 { font-size: 1.15rem; margin-top: 0; color: #f8fafc; }
    .pill { display: inline-block; background: #064e3b; color: #6ee7b7; padding: 0.2rem 0.65rem; border-radius: 6px; font-size: 0.78rem; font-weight: 600; letter-spacing: 0.03em; }
    .tabs { display: flex; gap: 0.5rem; flex-wrap: wrap; margin-bottom: 1.25rem; }
    .tab-btn { background: #1e293b; color: #cbd5e1; border: 1px solid #334155; padding: 0.5rem 0.9rem; border-radius: 6px; cursor: pointer; font-weight: 500; }
    .tab-btn.active { background: #2563eb; color: #ffffff; border-color: #3b82f6; }
    .grid { display: grid; grid-template-columns: 2fr 1fr; gap: 1.25rem; }
    @media (max-width: 860px) { .grid { grid-template-columns: 1fr; } }
    .card { background: #111827; border: 1px solid #1f2937; border-radius: 8px; padding: 1.15rem 1.25rem; margin-bottom: 1rem; }
    .row { display: flex; gap: 0.65rem; flex-wrap: wrap; align-items: center; margin-bottom: 0.75rem; }
    label { font-size: 0.82rem; color: #94a3b8; display: block; margin-bottom: 0.25rem; }
    button, select, textarea, input { font: inherit; border-radius: 6px; border: 1px solid #374151; background: #030712; color: #f8fafc; padding: 0.5rem 0.75rem; }
    button.primary, .aios-container button { background: #2563eb; border-color: #3b82f6; cursor: pointer; font-weight: 500; margin-right: 0.4rem; margin-bottom: 0.4rem; }
    button.primary:hover, .aios-container button:hover { background: #1d4ed8; }
    textarea { width: 100%; box-sizing: border-box; min-height: 88px; font-family: ui-monospace, monospace; font-size: 0.85rem; margin-bottom: 0.65rem; }
    input.full { width: 100%; box-sizing: border-box; margin-bottom: 0.65rem; }
    pre { background: #030712; border: 1px solid #1e293b; padding: 0.85rem; border-radius: 6px; overflow-x: auto; font-size: 0.8rem; max-height: 360px; margin: 0.5rem 0 0; }
    .hidden { display: none; }
    .ws-item { font-family: ui-monospace, monospace; font-size: 0.76rem; padding: 0.45rem 0.6rem; border-bottom: 1px solid #1e293b; color: #93c5fd; }
    .os-panel > div { background: #0b1120; border: 1px solid #1e293b; border-radius: 6px; padding: 0.85rem 1rem; margin-top: 0.75rem; }
    .benchmark-table { width: 100%; border-collapse: collapse; margin-top: 0.5rem; }
    .benchmark-table th, .benchmark-table td { border: 1px solid #1e293b; padding: 0.45rem 0.65rem; text-align: left; }
  </style>
</head>
<body>
  <header>
    <h1>AI-OS Multi-Agent Control Center <span class="pill">PORT ${PORT} ONLINE</span></h1>
    <div style="font-size:0.85rem;color:#94a3b8;">Kernel-001 • 5 OS Engines • ${domains.length} Domain Graphs • React Webview • WS Bridge</div>
  </header>

  <nav class="tabs">
    <button class="tab-btn active" onclick="switchTab('kernel', this)">1. Kernel &amp; Knowledge</button>
    <button class="tab-btn" onclick="switchTab('learn', this)">2. LearnOS</button>
    <button class="tab-btn" onclick="switchTab('engineer', this)">3. EngineerOS</button>
    <button class="tab-btn" onclick="switchTab('research', this)">4. ResearchOS</button>
    <button class="tab-btn" onclick="switchTab('career', this)">5. CareerOS</button>
    <button class="tab-btn" onclick="switchTab('startup', this)">6. StartupOS</button>
    <button class="tab-btn" onclick="switchTab('webview', this)">7. React Webview UI (.tsx)</button>
  </nav>

  <div class="grid">
    <main>
      <section id="tab-kernel">
        <div class="card">
          <h2>KERNEL-001 Cognitive Pipeline (Input → Intent → Reasoning → Plan → Validation)</h2>
          <div class="row">
            <input id="intentInput" style="flex:1" value="I want to study Arrays and Sorting in DSA." />
            <button class="primary" onclick="runIntent()">Execute Kernel Pipeline</button>
          </div>
          <pre id="intentOut">Click "Execute Kernel Pipeline" to trace the full cognitive loop.</pre>
        </div>
        <div class="card">
          <h2>SERVICE-002 Knowledge Graph Explorer (${domains.length} Domains)</h2>
          <div class="row">
            <select id="domainSelect">${domains.map((d) => `<option value="${d}">${d}</option>`).join('')}</select>
            <button class="primary" onclick="loadDomain()">Hydrate Domain Graph</button>
          </div>
          <pre id="domainOut">Select a domain to inspect its nodes, complexity contracts, and cross-links.</pre>
        </div>
      </section>

      <section id="tab-learn" class="hidden">
        <div class="card">
          <h2>LearnOS — Curriculum Generator, First-Principles Teacher &amp; Mastery Assessor</h2>
          <div class="row">
            <select id="learnConcept">
              <option value="Arrays">Arrays</option>
              <option value="Linked Lists">Linked Lists</option>
              <option value="Hash Maps">Hash Maps</option>
              <option value="Stacks">Stacks</option>
              <option value="Queues">Queues</option>
              <option value="Trees">Trees</option>
              <option value="Graphs">Graphs</option>
              <option value="Sliding Window">Sliding Window</option>
            </select>
            <button class="primary" onclick="runLearn()">Generate Lesson &amp; Assess Mastery</button>
          </div>
          <pre id="learnOut">Select a DSA concept to generate a personalized syllabus, first-principles breakdown, practice exercise, and mastery score update.</pre>
        </div>
      </section>

      <section id="tab-engineer" class="hidden">
        <div class="card">
          <h2>EngineerOS — AST Loop Complexity, Security Scanner &amp; Architecture Planner</h2>
          <label>System Requirements (for ArchitecturePlanner):</label>
          <input id="engReqs" class="full" value="Build a highly scalable microservice system with auth and Redis caching." />
          <label>Source Code Snippet (for QualityReviewer Big-O &amp; Security Audit):</label>
          <textarea id="codeInput">function queryUsers(arr, userInput) {
  for (let i = 0; i < arr.length; i++) {
    for (let j = 0; j < arr.length; j++) {
      const sql = "SELECT * FROM users WHERE name = '" + userInput + "'";
    }
  }
}</textarea>
          <button class="primary" onclick="runReview()">Run EngineerOS Audit &amp; Architecture Plan</button>
          <pre id="reviewOut">Click "Run EngineerOS Audit" to inspect Big-O loop depth, OWASP security findings, and microservice topology.</pre>
        </div>
      </section>

      <section id="tab-research" class="hidden">
        <div class="card">
          <h2>ResearchOS — Paper Entity Extraction &amp; Benchmark Delta Reasoning</h2>
          <label>Academic Paper Abstract / Finding:</label>
          <textarea id="researchText">Optimizing Graph Layouts (DOI: 10.1145/3586.3587) introduces cache-aware adjacency lists for Graphs, reaching 96.4% accuracy.</textarea>
          <button class="primary" onclick="runResearch()">Ingest Paper &amp; Run Benchmark Reasoning Pass</button>
          <pre id="researchOut">Click to extract AcademicPaper/ConceptMapping entities and run KERNEL-001 delta significance evaluation.</pre>
        </div>
      </section>

      <section id="tab-career" class="hidden">
        <div class="card">
          <h2>CareerOS — Atomic Resume Claim Extractor, Gap Analyzer &amp; Adaptive Interviewer</h2>
          <label>Candidate Resume Bullets:</label>
          <textarea id="resumeInput">Architected high-throughput Node.js and TypeScript microservices on AWS, reducing p99 API latency by 42%.
Built React observability dashboards and PostgreSQL indexing pipelines for 50k req/s.</textarea>
          <label>Candidate Mock Interview Answer (STAR Credibility Evaluation):</label>
          <textarea id="answerInput">When our API latency spiked under load, I designed a Redis read-through cache and composite PostgreSQL index, which reduced p99 latency by 42% in production.</textarea>
          <button class="primary" onclick="runCareer()">Analyze Resume Claims, Gaps &amp; Interview Credibility</button>
          <pre id="careerOut">Click to extract atomic testable claims, compute ATS skill gaps, generate 3 Behavioral + 2 Technical questions, and score the interview answer.</pre>
        </div>
      </section>

      <section id="tab-startup" class="hidden">
        <div class="card">
          <h2>StartupOS — Lean Canvas Validator, MVP Task Planner &amp; Pitch Deck Generator</h2>
          <label>Startup / Product Thesis:</label>
          <input id="startupInput" class="full" value="Autonomous local-first developer agent & architecture verification platform" />
          <button class="primary" onclick="runStartup()">Generate Lean Canvas, MVP Architecture &amp; Pitch Deck</button>
          <pre id="startupOut">Click to validate market feasibility, deconstruct Lean Canvas assumptions, and generate EngineerOS MVP tasks.</pre>
        </div>
      </section>

      <section id="tab-webview" class="hidden">
        <div class="card">
          <h2>Live React Webview Component Tree (website/vscode_extension/src/webview/App.tsx)</h2>
          <div id="react-webview-root">Loading React Webview bundle...</div>
        </div>
      </section>
    </main>

    <aside>
      <div class="card">
        <h2>BridgeProxy Live WebSocket Stream</h2>
        <div class="row">
          <button class="primary" onclick="sendWsPing()">Send WS Task (AIOS:AnalyzeCode)</button>
        </div>
        <div id="wsLog" style="background:#030712;border:1px solid #1e293b;border-radius:6px;min-height:240px;max-height:480px;overflow-y:auto;"></div>
      </div>
    </aside>
  </div>

  <script>
    function switchTab(id, btn) {
      document.querySelectorAll('main > section').forEach(s => s.classList.add('hidden'));
      document.getElementById('tab-' + id).classList.remove('hidden');
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    }

    function appendWsLog(text) {
      const el = document.getElementById('wsLog');
      const div = document.createElement('div');
      div.className = 'ws-item';
      div.textContent = '[' + new Date().toLocaleTimeString() + '] ' + text;
      el.prepend(div);
    }

    const wsProto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(wsProto + '//' + location.host);
    ws.onopen = () => appendWsLog('Connected to BridgeProxy WebSocket on ' + location.host);
    ws.onmessage = (ev) => {
      appendWsLog(ev.data);
      try {
        window.postMessage(JSON.parse(ev.data), '*');
      } catch {}
    };

    window.acquireVsCodeApi = () => ({
      postMessage: (msg) => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify(msg));
        }
      }
    });

    function sendWsPing() {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ cmd: 'AIOS:AnalyzeCode', data: 'for(let i=0;i<n;i++){}' }));
      }
    }

    async function runIntent() {
      const input = document.getElementById('intentInput').value;
      const res = await fetch('/api/intent', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ input }) });
      document.getElementById('intentOut').textContent = JSON.stringify(await res.json(), null, 2);
    }
    async function loadDomain() {
      const name = document.getElementById('domainSelect').value;
      const res = await fetch('/api/domains/' + encodeURIComponent(name));
      document.getElementById('domainOut').textContent = JSON.stringify(await res.json(), null, 2);
    }
    async function runLearn() {
      const concept = document.getElementById('learnConcept').value;
      const res = await fetch('/api/learn', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ concept }) });
      document.getElementById('learnOut').textContent = JSON.stringify(await res.json(), null, 2);
    }
    async function runReview() {
      const code = document.getElementById('codeInput').value;
      const requirements = document.getElementById('engReqs').value;
      const res = await fetch('/api/analyze', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code, requirements }) });
      document.getElementById('reviewOut').textContent = JSON.stringify(await res.json(), null, 2);
    }
    async function runResearch() {
      const text = document.getElementById('researchText').value;
      const res = await fetch('/api/research', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) });
      document.getElementById('researchOut').textContent = JSON.stringify(await res.json(), null, 2);
    }
    async function runCareer() {
      const resumeText = document.getElementById('resumeInput').value;
      const answerTranscript = document.getElementById('answerInput').value;
      const res = await fetch('/api/career', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ resumeText, answerTranscript }) });
      document.getElementById('careerOut').textContent = JSON.stringify(await res.json(), null, 2);
    }
    async function runStartup() {
      const idea = document.getElementById('startupInput').value;
      const res = await fetch('/api/startup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idea }) });
      document.getElementById('startupOut').textContent = JSON.stringify(await res.json(), null, 2);
    }
    loadDomain();
  </script>
  <script src="/webview.js"></script>
</body>
</html>`);
    return;
  }

  return sendJson(res, 404, { error: 'Not found' });
});

const proxy = new BridgeProxy();
proxy.start(server);

proxy.on('message_received', async (msg) => {
  try {
    const cmd = msg?.cmd || msg?.payload?.command;
    const data = msg?.data ?? msg?.payload?.context ?? '';
    if (cmd === 'AIOS:AnalyzeCode' || cmd === 'AIOS.AnalyzeCode' || cmd === 'Analyze') {
      const result = qualityReviewer.reviewCode(String(data));
      proxy.streamToUI({ source: 'ENG-ENG-03', payload: { bigO: result.complexity, findings: result.findings } });
    } else if (cmd === 'AIOS:MasterConcept' || cmd === 'AIOS.MasterConcept') {
      const dsa = knowledge.queryNode('dsa_mastery');
      const node = dsa?.nodes?.find((n) => n.id === data);
      proxy.streamToUI({ source: 'LRN-ENG-01', payload: { concept: data, path: node?.prerequisites || [] } });
    } else {
      proxy.streamToUI({ source: 'KERNEL-001', payload: msg });
    }
  } catch (err) {
    proxy.streamToUI({ source: 'ERROR', payload: { message: err.message } });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`AI-OS unified server & BridgeProxy listening on http://${HOST}:${PORT}`);
});
