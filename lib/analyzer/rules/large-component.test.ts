import { describe, it, expect } from 'vitest';
import { parseFile } from '@/lib/analyzer/ast-parser';
import { detectComponents } from '@/lib/analyzer/component-detector';
import { checkLargeComponent } from './large-component';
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

describe('checkLargeComponent', () => {
  it('fires medium for component >150 lines', () => {
    const lines = Array.from({ length: 160 }, (_, i) => `  const x${i} = ${i};`);
    const code = `function BigComponent() {\n${lines.join('\n')}\n  return <div />;\n}`;
    const ctx = makeContext(code);
    const result = checkLargeComponent(ctx);
    expect(result.issues.length).toBeGreaterThanOrEqual(1);
    const lineIssue = result.issues.find((i) => i.id.includes('lines'));
    expect(lineIssue?.severity).toBe('medium');
  });

  it('fires high for component >300 lines', () => {
    const lines = Array.from({ length: 310 }, (_, i) => `  const x${i} = ${i};`);
    const code = `function HugeComponent() {\n${lines.join('\n')}\n  return <div />;\n}`;
    const ctx = makeContext(code);
    const result = checkLargeComponent(ctx);
    const lineIssue = result.issues.find((i) => i.id.includes('lines'));
    expect(lineIssue?.severity).toBe('high');
  });

  it('fires medium for component with >5 hooks', () => {
    const hooks = Array.from({ length: 7 }, (_, i) => `  const [s${i}, setS${i}] = useState(${i});`);
    const code = `function HookyComponent() {\n${hooks.join('\n')}\n  return <div />;\n}`;
    const ctx = makeContext(code);
    const result = checkLargeComponent(ctx);
    const hookIssue = result.issues.find((i) => i.id.includes('hooks'));
    expect(hookIssue).toBeDefined();
    expect(hookIssue?.severity).toBe('medium');
  });

  it('does not fire for small component with few hooks', () => {
    const code = `
function SmallComponent() {
  const [x, setX] = useState(0);
  return <div>{x}</div>;
}
`;
    const ctx = makeContext(code);
    const result = checkLargeComponent(ctx);
    expect(result.issues).toHaveLength(0);
  });

  it('does not fire for non-component code', () => {
    const code = `const x = 1;\nconst y = 2;`;
    const ctx = makeContext(code);
    const result = checkLargeComponent(ctx);
    expect(result.issues).toHaveLength(0);
  });
});
