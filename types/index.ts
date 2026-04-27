import type * as ts from 'typescript';

// ─── Severity ───────────────────────────────────────────────

export type Severity = 'high' | 'medium' | 'low';

// ─── Performance Issue ──────────────────────────────────────

export interface PerformanceIssue {
  id: string;
  ruleId: string;
  severity: Severity;
  title: string;
  description: string;
  filePath: string;
  lineNumber: number;
  endLineNumber?: number;
  componentName: string;
  codeSnippet: string;
  aiExplanation?: string;
  suggestedFix?: string;
  fixedCode?: string;
}

// ─── Component Info ─────────────────────────────────────────

export interface ComponentInfo {
  name: string;
  filePath: string;
  startLine: number;
  endLine: number;
  lineCount: number;
  hookCount: number;
  isMemoized: boolean;
  complexity: number;
  hasJsxReturn: boolean;
}

// ─── Analysis Result ────────────────────────────────────────

export interface AnalysisResult {
  id: string;
  repoUrl: string;
  timestamp: number;
  score: number;
  issues: PerformanceIssue[];
  components: ComponentInfo[];
  fileCount: number;
  analyzedFileCount: number;
}

// ─── AI Explanation ─────────────────────────────────────────

export interface AIExplanation {
  explanation: string;
  suggestedFix: string;
  fixedCode: string;
}

// ─── Analysis Rule Types ────────────────────────────────────

export interface RuleContext {
  sourceFile: ts.SourceFile;
  filePath: string;
  components: ComponentInfo[];
  sourceCode: string;
}

export interface RuleResult {
  ruleId: string;
  issues: PerformanceIssue[];
}

// ─── AI Provider Config ─────────────────────────────────────

export type AIProvider = 'groq' | 'together' | 'huggingface' | 'ollama';

export interface ProviderConfig {
  provider: AIProvider;
  apiKey?: string;
  baseUrl?: string;
  model: string;
  temperature?: number;
}

// ─── Chat Message (OpenAI-compatible) ───────────────────────

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

// ─── API Response Shapes ────────────────────────────────────

export interface AnalyzeResponse {
  id: string;
  status: 'complete' | 'error';
  issueCount: number;
  score: number;
}

export interface ErrorResponse {
  error: string;
  details?: unknown;
}
