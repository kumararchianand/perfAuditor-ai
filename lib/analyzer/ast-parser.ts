import * as ts from 'typescript';

export function parseFile(fileName: string, content: string): ts.SourceFile {
  return ts.createSourceFile(
    fileName,
    content,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
}

export function walkAST(
  node: ts.Node,
  visitor: (node: ts.Node) => void,
): void {
  visitor(node);
  ts.forEachChild(node, (child) => walkAST(child, visitor));
}

export function getLineNumber(
  node: ts.Node,
  sourceFile: ts.SourceFile,
): number {
  return sourceFile.getLineAndCharacterOfPosition(node.getStart()).line + 1;
}

export function getSourceText(
  node: ts.Node,
  sourceFile: ts.SourceFile,
): string {
  return node.getText(sourceFile);
}
