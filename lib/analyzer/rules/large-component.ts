import type { RuleContext, RuleResult, PerformanceIssue } from '@/types';

const LINE_THRESHOLD_MEDIUM = 150;
const LINE_THRESHOLD_HIGH = 300;
const HOOK_THRESHOLD = 5;

export function checkLargeComponent(context: RuleContext): RuleResult {
  const issues: PerformanceIssue[] = [];

  for (const component of context.components) {
    if (component.lineCount > LINE_THRESHOLD_HIGH) {
      issues.push({
        id: `large-component-lines-${component.startLine}`,
        ruleId: 'large-component',
        severity: 'high',
        title: `Component "${component.name}" is ${component.lineCount} lines`,
        description: `Components over ${LINE_THRESHOLD_HIGH} lines are very difficult to maintain and optimize. Split into smaller, focused sub-components.`,
        filePath: context.filePath,
        lineNumber: component.startLine,
        endLineNumber: component.endLine,
        componentName: component.name,
        codeSnippet: `function ${component.name}() { /* ${component.lineCount} lines */ }`,
      });
    } else if (component.lineCount > LINE_THRESHOLD_MEDIUM) {
      issues.push({
        id: `large-component-lines-${component.startLine}`,
        ruleId: 'large-component',
        severity: 'medium',
        title: `Component "${component.name}" is ${component.lineCount} lines`,
        description: `Components over ${LINE_THRESHOLD_MEDIUM} lines should be split into smaller sub-components for better readability and render performance.`,
        filePath: context.filePath,
        lineNumber: component.startLine,
        endLineNumber: component.endLine,
        componentName: component.name,
        codeSnippet: `function ${component.name}() { /* ${component.lineCount} lines */ }`,
      });
    }

    if (component.hookCount > HOOK_THRESHOLD) {
      issues.push({
        id: `large-component-hooks-${component.startLine}`,
        ruleId: 'large-component',
        severity: 'medium',
        title: `Component "${component.name}" uses ${component.hookCount} hooks`,
        description: `Components with more than ${HOOK_THRESHOLD} hooks are doing too much. Extract related hooks into custom hooks or split the component.`,
        filePath: context.filePath,
        lineNumber: component.startLine,
        endLineNumber: component.endLine,
        componentName: component.name,
        codeSnippet: `function ${component.name}() { /* ${component.hookCount} hooks */ }`,
      });
    }
  }

  return { ruleId: 'large-component', issues };
}
