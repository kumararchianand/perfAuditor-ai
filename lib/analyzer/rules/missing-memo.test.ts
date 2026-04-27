import { describe, it, expect } from 'vitest';
import { parseFile } from '@/lib/analyzer/ast-parser';
import { detectComponents } from '@/lib/analyzer/component-detector';
import { checkMissingMemo } from './missing-memo';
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

describe('checkMissingMemo', () => {
  it('fires for .filter() not in useMemo inside a component', () => {
    const code = `
function UserList({ users }) {
  const active = users.filter(u => u.active);
  return <ul>{active.map(u => <li key={u.id}>{u.name}</li>)}</ul>;
}
`;
    const ctx = makeContext(code);
    const result = checkMissingMemo(ctx);
    const filterIssue = result.issues.find((i) => i.title.includes('.filter()'));
    expect(filterIssue).toBeDefined();
    expect(filterIssue?.severity).toBe('medium');
  });

  it('fires for .sort() not in useMemo inside a component', () => {
    const code = `
function SortedList({ items }) {
  const sorted = items.sort((a, b) => a.name.localeCompare(b.name));
  return <div>{sorted.map(i => <span key={i.id}>{i.name}</span>)}</div>;
}
`;
    const ctx = makeContext(code);
    const result = checkMissingMemo(ctx);
    const sortIssue = result.issues.find((i) => i.title.includes('.sort()'));
    expect(sortIssue).toBeDefined();
  });

  it('does not fire when wrapped in useMemo', () => {
    const code = `
function UserList({ users }) {
  const active = useMemo(() => users.filter(u => u.active), [users]);
  return <ul>{active.map(u => <li key={u.id}>{u.name}</li>)}</ul>;
}
`;
    const ctx = makeContext(code);
    const result = checkMissingMemo(ctx);
    const filterIssue = result.issues.find((i) => i.title.includes('.filter()'));
    expect(filterIssue).toBeUndefined();
  });

  it('does not fire for array methods outside components', () => {
    const code = `
const data = [1, 2, 3].filter(x => x > 1);
`;
    const ctx = makeContext(code);
    const result = checkMissingMemo(ctx);
    expect(result.issues).toHaveLength(0);
  });

  it('fires for chained expensive operations', () => {
    const code = `
function Dashboard({ items }) {
  const processed = items.filter(i => i.active).sort((a, b) => a.order - b.order);
  return <div>{processed.map(i => <span key={i.id}>{i.name}</span>)}</div>;
}
`;
    const ctx = makeContext(code);
    const result = checkMissingMemo(ctx);
    expect(result.issues.length).toBeGreaterThanOrEqual(1);
  });
});
