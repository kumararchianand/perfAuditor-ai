import { describe, it, expect } from 'vitest';
import { parseFile } from '@/lib/analyzer/ast-parser';
import { detectComponents } from '@/lib/analyzer/component-detector';
import { checkMissingKeys } from './missing-keys';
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

describe('checkMissingKeys', () => {
  it('fires when .map() JSX element has no key', () => {
    const code = `
function TodoList({ todos }) {
  return (
    <ul>
      {todos.map(todo => (
        <li>{todo.text}</li>
      ))}
    </ul>
  );
}
`;
    const ctx = makeContext(code);
    const result = checkMissingKeys(ctx);
    expect(result.issues).toHaveLength(1);
    expect(result.issues[0].severity).toBe('high');
    expect(result.issues[0].ruleId).toBe('missing-keys');
  });

  it('fires for self-closing JSX without key in .map()', () => {
    const code = `
function List({ items }) {
  return <div>{items.map(item => <Item name={item.name} />)}</div>;
}
`;
    const ctx = makeContext(code);
    const result = checkMissingKeys(ctx);
    expect(result.issues).toHaveLength(1);
  });

  it('does not fire when key is present', () => {
    const code = `
function TodoList({ todos }) {
  return (
    <ul>
      {todos.map(todo => (
        <li key={todo.id}>{todo.text}</li>
      ))}
    </ul>
  );
}
`;
    const ctx = makeContext(code);
    const result = checkMissingKeys(ctx);
    expect(result.issues).toHaveLength(0);
  });

  it('does not fire for self-closing JSX with key', () => {
    const code = `
function List({ items }) {
  return <div>{items.map(item => <Item key={item.id} name={item.name} />)}</div>;
}
`;
    const ctx = makeContext(code);
    const result = checkMissingKeys(ctx);
    expect(result.issues).toHaveLength(0);
  });

  it('fires for block body .map() without key', () => {
    const code = `
function List({ items }) {
  return (
    <div>
      {items.map(item => {
        return <span>{item.name}</span>;
      })}
    </div>
  );
}
`;
    const ctx = makeContext(code);
    const result = checkMissingKeys(ctx);
    expect(result.issues).toHaveLength(1);
  });

  it('does not fire when there is no .map() call', () => {
    const code = `
function App() {
  return <div>Hello</div>;
}
`;
    const ctx = makeContext(code);
    const result = checkMissingKeys(ctx);
    expect(result.issues).toHaveLength(0);
  });
});
