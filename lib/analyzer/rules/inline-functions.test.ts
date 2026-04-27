import { describe, it, expect } from 'vitest';
import { parseFile } from '@/lib/analyzer/ast-parser';
import { detectComponents } from '@/lib/analyzer/component-detector';
import { checkInlineFunctions } from './inline-functions';
import type { RuleContext } from '@/types';

function makeContext(code: string): RuleContext {
  const sf = parseFile('test.tsx', code);
  return {
    sourceFile: sf,
    filePath: 'test.tsx',
    components: detectComponents(sf, 'test.tsx', code),
    sourceCode: code,
  };
}

describe('checkInlineFunctions', () => {
  it('fires for inline arrow function in JSX prop', () => {
    const code = `
function App() {
  return <button onClick={() => console.log('hi')}>Click</button>;
}
`;
    const ctx = makeContext(code);
    const result = checkInlineFunctions(ctx);
    expect(result.issues.length).toBeGreaterThanOrEqual(1);
    expect(result.issues[0].ruleId).toBe('inline-functions');
  });

  it('fires with medium severity when inside .map()', () => {
    const code = `
function List({ items }) {
  return (
    <ul>
      {items.map(item => (
        <li key={item.id} onClick={() => select(item.id)}>{item.name}</li>
      ))}
    </ul>
  );
}
`;
    const ctx = makeContext(code);
    const result = checkInlineFunctions(ctx);
    expect(result.issues.length).toBeGreaterThanOrEqual(1);
    const mapIssue = result.issues.find((i) => i.severity === 'medium');
    expect(mapIssue).toBeDefined();
    expect(mapIssue?.title).toContain('.map()');
  });

  it('fires for inline object literal in JSX prop', () => {
    const code = `
function App() {
  return <div style={{ color: 'red' }}>hello</div>;
}
`;
    const ctx = makeContext(code);
    const result = checkInlineFunctions(ctx);
    const objIssue = result.issues.find((i) => i.title.includes('Inline object'));
    expect(objIssue).toBeDefined();
    expect(objIssue?.severity).toBe('low');
  });

  it('does not fire for string props', () => {
    const code = `
function App() {
  return <div className="test">hello</div>;
}
`;
    const ctx = makeContext(code);
    const result = checkInlineFunctions(ctx);
    expect(result.issues).toHaveLength(0);
  });

  it('does not fire for variable reference props', () => {
    const code = `
function App() {
  const handleClick = () => {};
  return <button onClick={handleClick}>Click</button>;
}
`;
    const ctx = makeContext(code);
    const result = checkInlineFunctions(ctx);
    expect(result.issues).toHaveLength(0);
  });
});
