import { nanoid } from 'nanoid';
import { parseFile } from './ast-parser';
import { detectComponents } from './component-detector';
import { checkLargeComponent } from './rules/large-component';
import { checkMissingMemo } from './rules/missing-memo';
import { checkInlineFunctions } from './rules/inline-functions';
import { checkMissingKeys } from './rules/missing-keys';
import { checkBundleImpact } from './rules/bundle-impact';
import type {
  AnalysisResult,
  RuleContext,
  RuleResult,
  PerformanceIssue,
  ComponentInfo,
} from '@/types';

type RuleFn = (context: RuleContext) => RuleResult;

const rules: RuleFn[] = [
  checkLargeComponent,
  checkMissingMemo,
  checkInlineFunctions,
  checkMissingKeys,
  checkBundleImpact,
];

const ANALYZABLE_EXTENSIONS = /\.(tsx?|jsx?)$/;

const EXCLUDED_PATTERNS = [
  /node_modules/,
  /\.next\//,
  /dist\//,
  /build\//,
  /\.test\./,
  /\.spec\./,
  /__tests__\//,
  /\.config\./,
  /next\.config/,
  /tailwind\.config/,
  /postcss\.config/,
  /eslint/,
  /vitest\.config/,
  /next-env\.d\.ts/,
];

const SEVERITY_WEIGHTS: Record<string, number> = {
  high: 10,
  medium: 5,
  low: 2,
};

function isAnalyzable(filePath: string): boolean {
  if (!ANALYZABLE_EXTENSIONS.test(filePath)) return false;
  return !EXCLUDED_PATTERNS.some((pattern) => pattern.test(filePath));
}

function calculateScore(issues: PerformanceIssue[]): number {
  const penalty = issues.reduce(
    (sum, issue) => sum + (SEVERITY_WEIGHTS[issue.severity] ?? 0),
    0,
  );
  return Math.max(0, Math.min(100, 100 - penalty));
}

export function analyzeRepository(
  files: Map<string, string>,
  repoUrl: string = '',
): AnalysisResult {
  const allIssues: PerformanceIssue[] = [];
  const allComponents: ComponentInfo[] = [];
  let analyzedFileCount = 0;

  for (const [filePath, sourceCode] of files) {
    if (!isAnalyzable(filePath)) continue;
    analyzedFileCount++;

    const sourceFile = parseFile(filePath, sourceCode);
    const components = detectComponents(sourceFile, filePath, sourceCode);
    allComponents.push(...components);

    const context: RuleContext = {
      sourceFile,
      filePath,
      components,
      sourceCode,
    };

    for (const rule of rules) {
      const result = rule(context);
      allIssues.push(...result.issues);
    }
  }

  // Sort: high → medium → low
  const severityOrder: Record<string, number> = { high: 0, medium: 1, low: 2 };
  allIssues.sort(
    (a, b) =>
      (severityOrder[a.severity] ?? 3) - (severityOrder[b.severity] ?? 3),
  );

  return {
    id: nanoid(),
    repoUrl,
    timestamp: Date.now(),
    score: calculateScore(allIssues),
    issues: allIssues,
    components: allComponents,
    fileCount: files.size,
    analyzedFileCount,
  };
}
