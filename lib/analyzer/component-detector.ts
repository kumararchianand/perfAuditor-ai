import * as ts from 'typescript';
import { walkAST, getLineNumber } from './ast-parser';
import type { ComponentInfo } from '@/types';

function hasJsxReturn(node: ts.Node): boolean {
  let found = false;
  function walk(n: ts.Node): void {
    if (found) return;
    if (
      ts.isJsxElement(n) ||
      ts.isJsxSelfClosingElement(n) ||
      ts.isJsxFragment(n)
    ) {
      found = true;
      return;
    }
    ts.forEachChild(n, walk);
  }
  walk(node);
  return found;
}

function countHooks(
  body: ts.Node,
  sourceFile: ts.SourceFile,
): number {
  let count = 0;
  walkAST(body, (node) => {
    if (
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      /^use[A-Z]/.test(node.expression.getText(sourceFile))
    ) {
      count++;
    }
  });
  return count;
}

function calculateComplexity(body: ts.Node): number {
  let complexity = 1;
  walkAST(body, (node) => {
    if (
      ts.isIfStatement(node) ||
      ts.isConditionalExpression(node) ||
      ts.isForStatement(node) ||
      ts.isForInStatement(node) ||
      ts.isForOfStatement(node) ||
      ts.isWhileStatement(node) ||
      ts.isCaseClause(node) ||
      ts.isCatchClause(node)
    ) {
      complexity++;
    }
    if (ts.isBinaryExpression(node)) {
      const op = node.operatorToken.kind;
      if (
        op === ts.SyntaxKind.AmpersandAmpersandToken ||
        op === ts.SyntaxKind.BarBarToken
      ) {
        complexity++;
      }
    }
  });
  return complexity;
}

function isMemoWrapped(node: ts.Node, sourceFile: ts.SourceFile): boolean {
  if (!node.parent) return false;

  // const Foo = memo(...)
  if (
    ts.isCallExpression(node.parent) &&
    ts.isIdentifier(node.parent.expression)
  ) {
    const text = node.parent.expression.getText(sourceFile);
    if (text === 'memo' || text === 'React.memo') return true;
  }

  // const Foo = React.memo(...)
  if (
    ts.isCallExpression(node.parent) &&
    ts.isPropertyAccessExpression(node.parent.expression)
  ) {
    const text = node.parent.expression.getText(sourceFile);
    if (text === 'React.memo') return true;
  }

  return false;
}

function checkParentMemo(
  varDecl: ts.VariableDeclaration,
  sourceFile: ts.SourceFile,
): boolean {
  const init = varDecl.initializer;
  if (!init || !ts.isCallExpression(init)) return false;
  const exprText = init.expression.getText(sourceFile);
  return exprText === 'memo' || exprText === 'React.memo';
}

export function detectComponents(
  sourceFile: ts.SourceFile,
  filePath: string,
  sourceCode: string,
): ComponentInfo[] {
  const components: ComponentInfo[] = [];

  walkAST(sourceFile, (node) => {
    // Pattern 1: function MyComponent() { return <div />; }
    if (ts.isFunctionDeclaration(node) && node.name && node.body) {
      const name = node.name.text;
      if (/^[A-Z]/.test(name) && hasJsxReturn(node.body)) {
        const startLine = getLineNumber(node, sourceFile);
        const endLine =
          sourceFile.getLineAndCharacterOfPosition(node.getEnd()).line + 1;
        components.push({
          name,
          filePath,
          startLine,
          endLine,
          lineCount: endLine - startLine + 1,
          hookCount: countHooks(node.body, sourceFile),
          isMemoized: isMemoWrapped(node, sourceFile),
          complexity: calculateComplexity(node.body),
          hasJsxReturn: true,
        });
        return;
      }
    }

    // Pattern 2: const MyComponent = () => <div />;
    // Pattern 3: const MyComponent = memo(() => <div />);
    if (
      ts.isVariableDeclaration(node) &&
      node.name &&
      ts.isIdentifier(node.name) &&
      node.initializer
    ) {
      const name = node.name.text;
      if (!/^[A-Z]/.test(name)) return;

      let funcNode: ts.ArrowFunction | ts.FunctionExpression | undefined;
      let memoized = false;

      // Direct: const Foo = () => ...
      if (
        ts.isArrowFunction(node.initializer) ||
        ts.isFunctionExpression(node.initializer)
      ) {
        funcNode = node.initializer;
      }

      // Wrapped: const Foo = memo(() => ...) or const Foo = React.memo(() => ...)
      if (ts.isCallExpression(node.initializer)) {
        const callExpr = node.initializer;
        const exprText = callExpr.expression.getText(sourceFile);
        if (
          (exprText === 'memo' || exprText === 'React.memo') &&
          callExpr.arguments.length > 0
        ) {
          const arg = callExpr.arguments[0];
          if (ts.isArrowFunction(arg) || ts.isFunctionExpression(arg)) {
            funcNode = arg;
            memoized = true;
          }
        }
      }

      if (funcNode && hasJsxReturn(funcNode)) {
        const body = funcNode.body;
        const declStart = getLineNumber(node, sourceFile);
        const declEnd =
          sourceFile.getLineAndCharacterOfPosition(node.getEnd()).line + 1;
        components.push({
          name,
          filePath,
          startLine: declStart,
          endLine: declEnd,
          lineCount: declEnd - declStart + 1,
          hookCount: countHooks(body, sourceFile),
          isMemoized: memoized || checkParentMemo(node, sourceFile),
          complexity: calculateComplexity(body),
          hasJsxReturn: true,
        });
      }
    }
  });

  return components;
}
