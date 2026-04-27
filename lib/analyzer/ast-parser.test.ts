import { describe, it, expect } from 'vitest';
import * as ts from 'typescript';
import { parseFile, walkAST, getLineNumber, getSourceText } from './ast-parser';

describe('parseFile', () => {
  it('parses TypeScript code into a SourceFile', () => {
    const sf = parseFile('test.ts', 'const x = 1;');
    expect(sf).toBeDefined();
    expect(sf.fileName).toBe('test.ts');
    expect(sf.languageVersion).toBe(ts.ScriptTarget.Latest);
  });

  it('parses TSX code with JSX elements', () => {
    const sf = parseFile('test.tsx', 'const el = <div>hello</div>;');
    expect(sf).toBeDefined();

    let foundJsx = false;
    ts.forEachChild(sf, function visit(node) {
      if (ts.isJsxElement(node)) foundJsx = true;
      ts.forEachChild(node, visit);
    });
    expect(foundJsx).toBe(true);
  });
});

describe('walkAST', () => {
  it('visits all nodes in the tree', () => {
    const sf = parseFile('test.ts', 'const x = 1;\nconst y = 2;');
    const kinds: ts.SyntaxKind[] = [];
    walkAST(sf, (node) => kinds.push(node.kind));
    expect(kinds.length).toBeGreaterThan(2);
    expect(kinds).toContain(ts.SyntaxKind.VariableDeclaration);
  });

  it('visits JSX nodes in TSX files', () => {
    const sf = parseFile('test.tsx', 'const el = <br />;');
    let foundSelfClosing = false;
    walkAST(sf, (node) => {
      if (ts.isJsxSelfClosingElement(node)) foundSelfClosing = true;
    });
    expect(foundSelfClosing).toBe(true);
  });
});

describe('getLineNumber', () => {
  it('returns 1-indexed line numbers', () => {
    const code = 'const a = 1;\nconst b = 2;\nconst c = 3;';
    const sf = parseFile('test.ts', code);
    const declarations: number[] = [];
    walkAST(sf, (node) => {
      if (ts.isVariableDeclaration(node)) {
        declarations.push(getLineNumber(node, sf));
      }
    });
    expect(declarations).toEqual([1, 2, 3]);
  });
});

describe('getSourceText', () => {
  it('extracts source text for a node', () => {
    const code = 'const greeting = "hello";';
    const sf = parseFile('test.ts', code);
    let text = '';
    walkAST(sf, (node) => {
      if (ts.isStringLiteral(node)) {
        text = getSourceText(node, sf);
      }
    });
    expect(text).toBe('"hello"');
  });

  it('extracts JSX element text', () => {
    const code = 'const el = <div className="test">content</div>;';
    const sf = parseFile('test.tsx', code);
    let text = '';
    walkAST(sf, (node) => {
      if (ts.isJsxElement(node)) {
        text = getSourceText(node, sf);
      }
    });
    expect(text).toBe('<div className="test">content</div>');
  });
});
