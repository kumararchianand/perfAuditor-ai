# TypeScript Compiler API — AST Patterns Cheat Sheet

Quick reference for the TypeScript Compiler API patterns used in perfAuditor-ai analysis rules.

## Parsing a TSX File

```typescript
import * as ts from 'typescript';

const sourceFile = ts.createSourceFile(
  'component.tsx',       // fileName (for diagnostics)
  sourceCode,            // file content string
  ts.ScriptTarget.Latest,
  true,                  // setParentNodes (needed for parent traversal)
  ts.ScriptKind.TSX      // CRITICAL for JSX support
);
```

## Walking the AST

```typescript
function walkAST(node: ts.Node, visitor: (node: ts.Node) => void): void {
  visitor(node);
  ts.forEachChild(node, (child) => walkAST(child, visitor));
}
```

## Getting Line Numbers

```typescript
// Returns 1-indexed line number
function getLineNumber(node: ts.Node, sourceFile: ts.SourceFile): number {
  return sourceFile.getLineAndCharacterOfPosition(node.getStart()).line + 1;
}
```

## Extracting Source Text

```typescript
function getSourceText(node: ts.Node, sourceFile: ts.SourceFile): string {
  return node.getText(sourceFile);
}
```

## Detecting React Components

### Function Declaration Component
```typescript
// function MyComponent() { return <div />; }
if (ts.isFunctionDeclaration(node) && node.name) {
  const name = node.name.text;
  if (/^[A-Z]/.test(name)) {
    // Capital letter = likely a React component
    // Verify it returns JSX (check return statements)
  }
}
```

### Arrow Function Component
```typescript
// const MyComponent = () => <div />;
// const MyComponent = () => { return <div />; };
if (ts.isVariableDeclaration(node) && node.name && ts.isIdentifier(node.name)) {
  const name = node.name.text;
  if (/^[A-Z]/.test(name) && node.initializer) {
    if (ts.isArrowFunction(node.initializer) || ts.isFunctionExpression(node.initializer)) {
      // Check if the function body contains JSX
    }
  }
}
```

### Checking for JSX in a Function Body
```typescript
function hasJsxReturn(node: ts.Node): boolean {
  let found = false;
  function walk(n: ts.Node) {
    if (found) return;
    if (ts.isJsxElement(n) || ts.isJsxSelfClosingElement(n) || ts.isJsxFragment(n)) {
      found = true;
      return;
    }
    ts.forEachChild(n, walk);
  }
  walk(node);
  return found;
}
```

## Detecting Hooks

```typescript
// useState, useEffect, useMemo, useCallback, useRef, custom hooks
if (ts.isCallExpression(node)) {
  const text = node.expression.getText(sourceFile);
  if (/^use[A-Z]/.test(text)) {
    // This is a hook call
    // text === 'useState' | 'useEffect' | 'useMemo' | etc.
  }
}
```

## Detecting React.memo

```typescript
if (ts.isCallExpression(node)) {
  const expr = node.expression.getText(sourceFile);
  if (expr === 'React.memo' || expr === 'memo') {
    // Component is wrapped in React.memo
    // node.arguments[0] is the wrapped component
  }
}
```

## Detecting JSX Props

```typescript
// <Component onClick={() => handleClick()} style={{ color: 'red' }} />
if (ts.isJsxAttribute(node) && node.initializer) {
  if (ts.isJsxExpression(node.initializer)) {
    const expr = node.initializer.expression;
    if (expr) {
      if (ts.isArrowFunction(expr) || ts.isFunctionExpression(expr)) {
        // Inline function in JSX prop
      }
      if (ts.isObjectLiteralExpression(expr)) {
        // Inline object in JSX prop
      }
    }
  }
}
```

## Detecting .map() Calls

```typescript
if (ts.isCallExpression(node)) {
  const expr = node.expression;
  if (ts.isPropertyAccessExpression(expr) && expr.name.text === 'map') {
    // This is a .map() call
    // Check the callback's return value for JSX with/without key prop
  }
}
```

## Detecting Import Statements

```typescript
if (ts.isImportDeclaration(node)) {
  const moduleSpecifier = node.moduleSpecifier;
  if (ts.isStringLiteral(moduleSpecifier)) {
    const moduleName = moduleSpecifier.text;
    // moduleName === 'lodash', 'moment', etc.
  }

  // Check if it's a namespace import: import * as _ from 'lodash'
  const importClause = node.importClause;
  if (importClause?.namedBindings && ts.isNamespaceImport(importClause.namedBindings)) {
    // Namespace import detected
  }
}
```

## Key SyntaxKind Values

| Pattern | Check Function |
|---------|---------------|
| `function foo() {}` | `ts.isFunctionDeclaration(node)` |
| `const foo = () => {}` | `ts.isVariableDeclaration(node)` + `ts.isArrowFunction(init)` |
| `foo()` | `ts.isCallExpression(node)` |
| `<div>` | `ts.isJsxElement(node)` |
| `<br />` | `ts.isJsxSelfClosingElement(node)` |
| `<></>` | `ts.isJsxFragment(node)` |
| `prop={value}` | `ts.isJsxAttribute(node)` |
| `{expression}` | `ts.isJsxExpression(node)` |
| `import x from 'y'` | `ts.isImportDeclaration(node)` |
| `if (x) {}` | `ts.isIfStatement(node)` |
| `x ? y : z` | `ts.isConditionalExpression(node)` |
| `for (...)` | `ts.isForStatement(node)` / `ts.isForOfStatement(node)` |
