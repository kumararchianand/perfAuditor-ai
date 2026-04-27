import * as ts from 'typescript';
import { walkAST, getLineNumber, getSourceText } from '@/lib/analyzer/ast-parser';
import type { RuleContext, RuleResult, PerformanceIssue } from '@/types';

export function checkInlineFunctions(context: RuleContext): RuleResult {
  const issues: PerformanceIssue[] = [];
  const { sourceFile, filePath } = context;

  walkAST(sourceFile, (node) => {
    if (!ts.isJsxAttribute(node)) return;
    if (!node.initializer || !ts.isJsxExpression(node.initializer)) return;

    const expr = node.initializer.expression;
    if (!expr) return;

    const attrName = node.name.getText(sourceFile);

    // Inline arrow function or function expression in JSX prop
    if (ts.isArrowFunction(expr) || ts.isFunctionExpression(expr)) {
      const insideMap = isInsideMapCallback(node);
      const componentName = findParentComponentName(node, sourceFile);

      issues.push({
        id: `inline-functions-${getLineNumber(node, sourceFile)}`,
        ruleId: 'inline-functions',
        severity: insideMap ? 'medium' : 'low',
        title: `Inline function in "${attrName}" prop${insideMap ? ' inside .map()' : ''}`,
        description: insideMap
          ? `Inline functions inside .map() create a new reference for every item on every render, defeating React.memo on child components. Extract to useCallback or a stable reference.`
          : `Inline function creates a new reference on every render. If the child component uses React.memo, this will cause unnecessary re-renders.`,
        filePath,
        lineNumber: getLineNumber(node, sourceFile),
        componentName: componentName ?? 'Unknown',
        codeSnippet: getSourceText(node, sourceFile),
      });
    }

    // Inline object literal in JSX prop
    if (ts.isObjectLiteralExpression(expr)) {
      const componentName = findParentComponentName(node, sourceFile);
      issues.push({
        id: `inline-functions-obj-${getLineNumber(node, sourceFile)}`,
        ruleId: 'inline-functions',
        severity: 'low',
        title: `Inline object in "${attrName}" prop`,
        description: `Inline object literals create a new reference on every render, defeating React.memo on child components. Move to a constant or useMemo.`,
        filePath,
        lineNumber: getLineNumber(node, sourceFile),
        componentName: componentName ?? 'Unknown',
        codeSnippet: getSourceText(node, sourceFile),
      });
    }
  });

  return { ruleId: 'inline-functions', issues };
}

function isInsideMapCallback(node: ts.Node): boolean {
  let current = node.parent;
  while (current) {
    if (
      ts.isCallExpression(current) &&
      ts.isPropertyAccessExpression(current.expression) &&
      current.expression.name.text === 'map'
    ) {
      return true;
    }
    current = current.parent;
  }
  return false;
}

function findParentComponentName(
  node: ts.Node,
  sourceFile: ts.SourceFile,
): string | null {
  let current = node.parent;
  while (current) {
    if (
      ts.isFunctionDeclaration(current) &&
      current.name &&
      /^[A-Z]/.test(current.name.text)
    ) {
      return current.name.text;
    }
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
