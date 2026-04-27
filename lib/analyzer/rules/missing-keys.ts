import * as ts from 'typescript';
import { walkAST, getLineNumber, getSourceText } from '@/lib/analyzer/ast-parser';
import type { RuleContext, RuleResult, PerformanceIssue } from '@/types';

export function checkMissingKeys(context: RuleContext): RuleResult {
  const issues: PerformanceIssue[] = [];
  const { sourceFile, filePath } = context;

  walkAST(sourceFile, (node) => {
    // Look for .map() calls
    if (
      !ts.isCallExpression(node) ||
      !ts.isPropertyAccessExpression(node.expression) ||
      node.expression.name.text !== 'map'
    ) {
      return;
    }

    const callback = node.arguments[0];
    if (!callback) return;
    if (!ts.isArrowFunction(callback) && !ts.isFunctionExpression(callback)) {
      return;
    }

    // Find JSX elements returned by the callback
    const jsxElements = findReturnedJsxElements(callback);

    for (const jsxEl of jsxElements) {
      if (!hasKeyProp(jsxEl)) {
        const componentName = findParentComponentName(node, sourceFile);
        issues.push({
          id: `missing-keys-${getLineNumber(jsxEl, sourceFile)}`,
          ruleId: 'missing-keys',
          severity: 'high',
          title: 'Missing "key" prop in list rendering',
          description:
            'JSX elements returned from .map() must have a unique "key" prop. Without keys, React cannot efficiently track list items, causing full list re-renders and potential state bugs.',
          filePath,
          lineNumber: getLineNumber(jsxEl, sourceFile),
          componentName: componentName ?? 'Unknown',
          codeSnippet: getSourceText(jsxEl, sourceFile),
        });
      }
    }
  });

  return { ruleId: 'missing-keys', issues };
}

function findReturnedJsxElements(
  callback: ts.ArrowFunction | ts.FunctionExpression,
): ts.Node[] {
  const elements: ts.Node[] = [];

  // Concise body: items.map(item => <li>...</li>)
  if (!ts.isBlock(callback.body)) {
    if (
      ts.isJsxElement(callback.body) ||
      ts.isJsxSelfClosingElement(callback.body) ||
      ts.isJsxFragment(callback.body)
    ) {
      elements.push(callback.body);
    }
    // Parenthesized: items.map(item => (<li>...</li>))
    if (ts.isParenthesizedExpression(callback.body)) {
      const inner = callback.body.expression;
      if (
        ts.isJsxElement(inner) ||
        ts.isJsxSelfClosingElement(inner) ||
        ts.isJsxFragment(inner)
      ) {
        elements.push(inner);
      }
    }
    return elements;
  }

  // Block body: find return statements
  function walkReturns(node: ts.Node): void {
    if (ts.isReturnStatement(node) && node.expression) {
      const expr = node.expression;
      if (
        ts.isJsxElement(expr) ||
        ts.isJsxSelfClosingElement(expr) ||
        ts.isJsxFragment(expr)
      ) {
        elements.push(expr);
      }
      if (ts.isParenthesizedExpression(expr)) {
        const inner = expr.expression;
        if (
          ts.isJsxElement(inner) ||
          ts.isJsxSelfClosingElement(inner) ||
          ts.isJsxFragment(inner)
        ) {
          elements.push(inner);
        }
      }
    }
    ts.forEachChild(node, walkReturns);
  }
  walkReturns(callback.body);

  return elements;
}

function hasKeyProp(node: ts.Node): boolean {
  let attributes: ts.JsxAttributes | undefined;

  if (ts.isJsxElement(node)) {
    attributes = node.openingElement.attributes;
  } else if (ts.isJsxSelfClosingElement(node)) {
    attributes = node.attributes;
  } else {
    // Fragments can't have keys
    return false;
  }

  return attributes.properties.some(
    (prop) => ts.isJsxAttribute(prop) && prop.name.getText() === 'key',
  );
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
