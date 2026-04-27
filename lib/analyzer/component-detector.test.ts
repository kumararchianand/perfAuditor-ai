import { describe, it, expect } from 'vitest';
import { parseFile } from './ast-parser';
import { detectComponents } from './component-detector';

describe('detectComponents', () => {
  it('detects function declaration components', () => {
    const code = `
function MyComponent() {
  return <div>hello</div>;
}
`;
    const sf = parseFile('test.tsx', code);
    const result = detectComponents(sf, 'test.tsx', code);
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('MyComponent');
    expect(result[0].hasJsxReturn).toBe(true);
    expect(result[0].isMemoized).toBe(false);
  });

  it('detects arrow function components', () => {
    const code = `
const MyComponent = () => {
  return <div>hello</div>;
};
`;
    const sf = parseFile('test.tsx', code);
    const result = detectComponents(sf, 'test.tsx', code);
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('MyComponent');
    expect(result[0].hasJsxReturn).toBe(true);
  });

  it('detects arrow function components with implicit return', () => {
    const code = `const Card = () => <div>card</div>;`;
    const sf = parseFile('test.tsx', code);
    const result = detectComponents(sf, 'test.tsx', code);
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('Card');
  });

  it('detects memo-wrapped components', () => {
    const code = `
const MyComponent = memo(() => {
  return <div>hello</div>;
});
`;
    const sf = parseFile('test.tsx', code);
    const result = detectComponents(sf, 'test.tsx', code);
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('MyComponent');
    expect(result[0].isMemoized).toBe(true);
  });

  it('detects React.memo wrapped components', () => {
    const code = `
const MyComponent = React.memo(() => {
  return <div>hello</div>;
});
`;
    const sf = parseFile('test.tsx', code);
    const result = detectComponents(sf, 'test.tsx', code);
    expect(result).toHaveLength(1);
    expect(result[0].isMemoized).toBe(true);
  });

  it('counts hooks correctly', () => {
    const code = `
function MyComponent() {
  const [x, setX] = useState(0);
  const [y, setY] = useState('');
  useEffect(() => {}, []);
  const ref = useRef(null);
  return <div>{x}{y}</div>;
}
`;
    const sf = parseFile('test.tsx', code);
    const result = detectComponents(sf, 'test.tsx', code);
    expect(result).toHaveLength(1);
    expect(result[0].hookCount).toBe(4);
  });

  it('ignores non-component functions (lowercase name)', () => {
    const code = `
function helper() {
  return <div>not a component</div>;
}
`;
    const sf = parseFile('test.tsx', code);
    const result = detectComponents(sf, 'test.tsx', code);
    expect(result).toHaveLength(0);
  });

  it('ignores functions without JSX return', () => {
    const code = `
function Calculate() {
  return 42;
}
`;
    const sf = parseFile('test.ts', code);
    const result = detectComponents(sf, 'test.ts', code);
    expect(result).toHaveLength(0);
  });

  it('detects multiple components in one file', () => {
    const code = `
function Header() {
  return <header>Header</header>;
}

const Footer = () => <footer>Footer</footer>;

const Sidebar = memo(() => <aside>Sidebar</aside>);
`;
    const sf = parseFile('test.tsx', code);
    const result = detectComponents(sf, 'test.tsx', code);
    expect(result).toHaveLength(3);
    const names = result.map((c) => c.name);
    expect(names).toContain('Header');
    expect(names).toContain('Footer');
    expect(names).toContain('Sidebar');
  });

  it('calculates complexity', () => {
    const code = `
function Complex() {
  const x = true;
  if (x) {
    return <div>a</div>;
  } else if (!x) {
    return <div>b</div>;
  }
  return x ? <span /> : <br />;
}
`;
    const sf = parseFile('test.tsx', code);
    const result = detectComponents(sf, 'test.tsx', code);
    expect(result).toHaveLength(1);
    expect(result[0].complexity).toBeGreaterThan(1);
  });
});
