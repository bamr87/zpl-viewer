import { expect } from 'chai';
import * as vscode from 'vscode';
import { waitForCondition } from '../helpers/vscode';

const COMPACT = '^XA^FO1,1^FDx^FS^XZ';
const LAID_OUT = '^XA\n  ^FO1,1\n  ^FDx\n  ^FS\n^XZ\n';

/**
 * Opens a compact label in an untitled document of its own. These tests used to
 * rewrite the shared `valid/hello.zpl` fixture in memory and never restore it,
 * so every later test that opened that fixture (the hover and deploy tests among
 * them) read this label instead, and passed only while the suite happened to run
 * them first.
 */
async function openCompactLabel(): Promise<vscode.TextEditor> {
  const document = await vscode.workspace.openTextDocument({
    language: 'zpl',
    content: COMPACT,
  });
  const editor = await vscode.window.showTextDocument(document);
  // An untitled document takes the platform's line ending (CRLF on Windows),
  // and the formatter rightly writes the document's own ending. Pin LF so the
  // expected text holds on every OS.
  await editor.edit((builder) => builder.setEndOfLine(vscode.EndOfLine.LF));
  return editor;
}

describe('integration: formatter command', () => {
  it('formats compact ZPL into one command per line', async () => {
    const editor = await openCompactLabel();

    // Ask VS Code for the edits our provider produces, then apply them.
    //
    // Driving `editor.action.formatDocument` instead makes the assertion
    // depend on the workbench having editor focus: with none, it formats
    // nothing and still resolves, so the test fails with the document
    // unchanged and no hint as to why. That is exactly what it did on the
    // macOS runner the first time this suite was able to run there.
    const edits = await vscode.commands.executeCommand<vscode.TextEdit[]>(
      'vscode.executeFormatDocumentProvider',
      editor.document.uri,
      { tabSize: 2, insertSpaces: true },
    );
    expect(edits, 'no formatting provider answered for a .zpl document').to.not.equal(
      undefined,
    );

    const workspaceEdit = new vscode.WorkspaceEdit();
    workspaceEdit.set(editor.document.uri, edits ?? []);
    expect(await vscode.workspace.applyEdit(workspaceEdit), 'edits applied').to.equal(
      true,
    );

    expect(editor.document.getText()).to.equal(LAID_OUT);
  });

  it('formats the label the command was handed, not whatever has focus', async () => {
    const editor = await openCompactLabel();
    // Put a webview between the command and the document: with the preview
    // focused there is no code editor for the workbench format command to act
    // on, so `labelStudio.formatDocument` has to apply its own edits.
    await vscode.commands.executeCommand('zplViewer.previewToSide');

    await vscode.commands.executeCommand(
      'labelStudio.formatDocument',
      editor.document.uri,
    );
    await waitForCondition(() => editor.document.getText() === LAID_OUT);
    expect(editor.document.getText()).to.equal(LAID_OUT);
  });
});
