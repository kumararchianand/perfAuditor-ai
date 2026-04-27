import * as ts from 'typescript';
import { walkAST, getLineNumber, getSourceText } from '@/lib/analyzer/ast-parser';
import type { RuleContext, RuleResult, PerformanceIssue } from '@/types';

interface LibraryInfo {
  name: string;
  sizeKB: number;
  alternative: string;
}

const LARGE_LIBRARIES: LibraryInfo[] = [
  { name: 'lodash', sizeKB: 70, alternative: 'lodash-es or individual lodash/* imports' },
  { name: 'moment', sizeKB: 67, alternative: 'date-fns (~3KB per function) or dayjs (~2KB)' },
  { name: 'axios', sizeKB: 14, alternative: 'native fetch API' },
  { name: 'styled-components', sizeKB: 16, alternative: 'Tailwind CSS or CSS modules' },
];

const LARGE_LIBRARY_NAMES = new Set(LARGE_LIBRARIES.map((l) => l.name));

export function checkBundleImpact(context: RuleContext): RuleResult {
  const issues: PerformanceIssue[] = [];
  const { sourceFile, filePath } = context;

  walkAST(sourceFile, (node) => {
    if (!ts.isImportDeclaration(node)) return;

    const moduleSpecifier = node.moduleSpecifier;
    if (!ts.isStringLiteral(moduleSpecifier)) return;

    const moduleName = moduleSpecifier.text;

    // Check if it's a known large library (exact match or scoped like lodash/*)
    const baseModule = moduleName.split('/')[0];
    if (!LARGE_LIBRARY_NAMES.has(baseModule)) return;

    // If it's a deep import like lodash/get, that's fine — skip
    if (baseModule === 'lodash' && moduleName.includes('/') && moduleName !== 'lodash') {
      return;
    }

    const libInfo = LARGE_LIBRARIES.find((l) => l.name === baseModule);
    if (!libInfo) return;

    const importClause = node.importClause;
    const isNamespaceImport =
      importClause?.namedBindings &&
      ts.isNamespaceImport(importClause.namedBindings);
    const isDefaultImport = importClause?.name !== undefined;
    const isNamedImport =
      importClause?.namedBindings &&
      ts.isNamedImports(importClause.namedBindings);

    // Named imports from the base package are still heavy for non-tree-shakeable packages
    // But namespace and default imports are worse
    let severity: 'high' | 'medium' = 'medium';
    let detail = '';

    if (isNamespaceImport) {
      severity = 'high';
      detail = `Namespace import (import * as ...) imports the entire library (~${libInfo.sizeKB}KB).`;
    } else if (isDefaultImport && !isNamedImport) {
      severity = 'high';
      detail = `Default import pulls in the entire library (~${libInfo.sizeKB}KB).`;
    } else {
      detail = `Importing from "${moduleName}" may pull in the full library (~${libInfo.sizeKB}KB) if it's not tree-shakeable.`;
    }

    issues.push({
      id: `bundle-impact-${getLineNumber(node, sourceFile)}`,
      ruleId: 'bundle-impact',
      severity,
      title: `Heavy import: "${moduleName}" (~${libInfo.sizeKB}KB)`,
      description: `${detail} Consider using ${libInfo.alternative}.`,
      filePath,
      lineNumber: getLineNumber(node, sourceFile),
      componentName: 'module-scope',
      codeSnippet: getSourceText(node, sourceFile),
    });
  });

  return { ruleId: 'bundle-impact', issues };
}
