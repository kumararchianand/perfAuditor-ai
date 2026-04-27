import { describe, it, expect } from 'vitest';
import { parseFile } from '@/lib/analyzer/ast-parser';
import { detectComponents } from '@/lib/analyzer/component-detector';
import { checkBundleImpact } from './bundle-impact';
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

describe('checkBundleImpact', () => {
  it('fires high for namespace import of lodash', () => {
    const code = `import * as _ from 'lodash';`;
    const ctx = makeContext(code);
    const result = checkBundleImpact(ctx);
    expect(result.issues).toHaveLength(1);
    expect(result.issues[0].severity).toBe('high');
    expect(result.issues[0].title).toContain('lodash');
  });

  it('fires high for default import of moment', () => {
    const code = `import moment from 'moment';`;
    const ctx = makeContext(code);
    const result = checkBundleImpact(ctx);
    expect(result.issues).toHaveLength(1);
    expect(result.issues[0].severity).toBe('high');
    expect(result.issues[0].title).toContain('moment');
  });

  it('fires medium for named import from lodash base', () => {
    const code = `import { sortBy } from 'lodash';`;
    const ctx = makeContext(code);
    const result = checkBundleImpact(ctx);
    expect(result.issues).toHaveLength(1);
    expect(result.issues[0].severity).toBe('medium');
  });

  it('does not fire for deep lodash imports', () => {
    const code = `import sortBy from 'lodash/sortBy';`;
    const ctx = makeContext(code);
    const result = checkBundleImpact(ctx);
    expect(result.issues).toHaveLength(0);
  });

  it('does not fire for lodash-es imports', () => {
    const code = `import { sortBy } from 'lodash-es';`;
    const ctx = makeContext(code);
    const result = checkBundleImpact(ctx);
    expect(result.issues).toHaveLength(0);
  });

  it('does not fire for safe libraries', () => {
    const code = `import { format } from 'date-fns';`;
    const ctx = makeContext(code);
    const result = checkBundleImpact(ctx);
    expect(result.issues).toHaveLength(0);
  });

  it('fires for axios default import', () => {
    const code = `import axios from 'axios';`;
    const ctx = makeContext(code);
    const result = checkBundleImpact(ctx);
    expect(result.issues).toHaveLength(1);
    expect(result.issues[0].title).toContain('axios');
  });

  it('fires for styled-components', () => {
    const code = `import styled from 'styled-components';`;
    const ctx = makeContext(code);
    const result = checkBundleImpact(ctx);
    expect(result.issues).toHaveLength(1);
  });
});
