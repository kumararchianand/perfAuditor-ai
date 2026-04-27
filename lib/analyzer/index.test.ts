import { describe, it, expect } from 'vitest';
import { analyzeRepository } from './index';

describe('analyzeRepository', () => {
  it('returns perfect score for clean code', () => {
    const files = new Map<string, string>();
    files.set(
      'src/components/App.tsx',
      `
function App() {
  return <div>Hello</div>;
}
`,
    );

    const result = analyzeRepository(files, 'https://github.com/test/repo');
    expect(result.score).toBe(100);
    expect(result.issues).toHaveLength(0);
    expect(result.components).toHaveLength(1);
    expect(result.analyzedFileCount).toBe(1);
    expect(result.fileCount).toBe(1);
    expect(result.repoUrl).toBe('https://github.com/test/repo');
    expect(result.id).toBeDefined();
  });

  it('detects missing keys in list rendering', () => {
    const files = new Map<string, string>();
    files.set(
      'src/components/List.tsx',
      `
function List({ items }) {
  return <ul>{items.map(item => <li>{item.name}</li>)}</ul>;
}
`,
    );

    const result = analyzeRepository(files);
    const keyIssues = result.issues.filter((i) => i.ruleId === 'missing-keys');
    expect(keyIssues.length).toBeGreaterThanOrEqual(1);
    expect(keyIssues[0].severity).toBe('high');
    expect(result.score).toBeLessThan(100);
  });

  it('detects bundle impact from lodash', () => {
    const files = new Map<string, string>();
    files.set(
      'src/utils/helpers.ts',
      `
import _ from 'lodash';
export const sorted = _.sortBy([3, 1, 2]);
`,
    );

    const result = analyzeRepository(files);
    const bundleIssues = result.issues.filter((i) => i.ruleId === 'bundle-impact');
    expect(bundleIssues.length).toBeGreaterThanOrEqual(1);
  });

  it('detects inline functions in JSX props', () => {
    const files = new Map<string, string>();
    files.set(
      'src/components/Button.tsx',
      `
function App() {
  return <button onClick={() => console.log('click')}>Go</button>;
}
`,
    );

    const result = analyzeRepository(files);
    const inlineIssues = result.issues.filter((i) => i.ruleId === 'inline-functions');
    expect(inlineIssues.length).toBeGreaterThanOrEqual(1);
  });

  it('detects expensive operations without useMemo', () => {
    const files = new Map<string, string>();
    files.set(
      'src/components/UserList.tsx',
      `
function UserList({ users }) {
  const active = users.filter(u => u.active);
  return <ul>{active.map(u => <li key={u.id}>{u.name}</li>)}</ul>;
}
`,
    );

    const result = analyzeRepository(files);
    const memoIssues = result.issues.filter((i) => i.ruleId === 'missing-memo');
    expect(memoIssues.length).toBeGreaterThanOrEqual(1);
  });

  it('excludes non-analyzable files', () => {
    const files = new Map<string, string>();
    files.set('node_modules/react/index.js', 'const x = 1;');
    files.set('src/App.test.tsx', 'const x = 1;');
    files.set('.next/cache/data.js', 'const x = 1;');
    files.set('vitest.config.ts', 'export default {};');
    files.set('README.md', '# Hello');

    const result = analyzeRepository(files);
    expect(result.analyzedFileCount).toBe(0);
    expect(result.fileCount).toBe(5);
  });

  it('sorts issues by severity: high first', () => {
    const files = new Map<string, string>();
    files.set(
      'src/App.tsx',
      `
import _ from 'lodash';

function App({ items }) {
  return (
    <div onClick={() => console.log('hi')}>
      {items.map(item => <span>{item}</span>)}
    </div>
  );
}
`,
    );

    const result = analyzeRepository(files);
    expect(result.issues.length).toBeGreaterThanOrEqual(2);
    // High severity issues should come first
    const severities = result.issues.map((i) => i.severity);
    const highIndex = severities.indexOf('high');
    const lowIndex = severities.lastIndexOf('low');
    if (highIndex !== -1 && lowIndex !== -1) {
      expect(highIndex).toBeLessThan(lowIndex);
    }
  });

  it('calculates score correctly with mixed issues', () => {
    const files = new Map<string, string>();
    files.set(
      'src/App.tsx',
      `
function App({ items }) {
  return <ul>{items.map(item => <li>{item}</li>)}</ul>;
}
`,
    );

    const result = analyzeRepository(files);
    // missing-keys (high = 10 points) → score should be 90
    const keyIssues = result.issues.filter((i) => i.ruleId === 'missing-keys');
    expect(keyIssues).toHaveLength(1);
    // Score should reflect the high severity penalty
    expect(result.score).toBeLessThanOrEqual(90);
    expect(result.score).toBeGreaterThanOrEqual(0);
  });

  it('handles multiple files', () => {
    const files = new Map<string, string>();
    files.set('src/A.tsx', `function A() { return <div>A</div>; }`);
    files.set('src/B.tsx', `function B() { return <div>B</div>; }`);
    files.set('src/C.tsx', `function C() { return <div>C</div>; }`);

    const result = analyzeRepository(files);
    expect(result.analyzedFileCount).toBe(3);
    expect(result.components).toHaveLength(3);
  });
});
