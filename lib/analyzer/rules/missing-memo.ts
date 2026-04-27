import * as ts from 'typescript';
import { walkAST, getLineNumber, getSourceText } from '@/lib/analyzer/ast-parser';
import type { RuleContext, RuleResult, PerformanceIssue } from '@/types';

const EXPENSIVE_METHODS = ['filter', 'map', 'reduce', 'sort', 'flatMap', 'find'];

export function checkMissingMemo(context: RuleContext): RuleResult {
  const issues: PerformanceIssue[] = [];
  const { sourceFile, filePath } = context;

  walkAST(sourceFile, (node) => {
    // Detect expensive array operations not wrapped in useMemo
    if (
      ts.isCallExpression(node) &&
      ts.isPropertyAccessExpression(node.expression)
    ) {
      const methodName = node.expression.name.text;
      if (EXPENSIVE_METHODS.includes(methodName)) {
        // Check if this is inside a useMemo callback
        if (!isInsideUseMemo(node)) {
          // Check if this is inside a component body (heuristic: inside a function with JSX)
          const parentComponent = findParentComponent(node, sourceFile);
          if (parentComponent) {
            issues.push({
              id: `missing-memo-computation-${getLineNumber(node, sourceFile)}`,
              ruleId: 'missing-memo',
              severity: 'medium',
              title: `Expensive .${methodName}() not wrapped in useMemo`,
              description: `Array .${methodName}() re-runs on every render. Wrap in useMemo() with proper dependencies to avoid unnecessary recalculations.`,
              filePath,
              lineNumber: getLineNumber(node, sourceFile),
              componentName: parentComponent,
              codeSnippet: getSourceText(node, sourceFile),
            });
          }
        }
      }
    }
  });

  return { ruleId: 'missing-memo', issues };
}

function isInsideUseMemo(node: ts.Node): boolean {
  let current = node.parent;
  while (current) {
    if (
      ts.isCallExpression(current) &&
      ts.isIdentifier(current.expression) &&
      current.expression.text === 'useMemo'
    ) {
      return true;
    }
    current = current.parent;
  }
  return false;
}

function findParentComponent(
  node: ts.Node,
  sourceFile: ts.SourceFile,
): string | null {
  let current = node.parent;
  while (current) {
    // function MyComponent() { ... }
    if (
      ts.isFunctionDeclaration(current) &&
      current.name &&
      /^[A-Z]/.test(current.name.text)
    ) {
      return current.name.text;
    }

    // const MyComponent = () => { ... }
    if (
      ts.isVariableDeclaration(current) &&
      ts.isIdentifier(current.name) &&
      /^[A-Z]/.test(current.name.text)
    ) {
      return current.name.text;
    }

    current = current.parent;
  }
  return null;
}
