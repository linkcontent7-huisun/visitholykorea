/**
 * 사전(dictionary.ts)을 거치지 않고 화면에 박힌 글자를 찾는다 (2026-12-11 다국어 전수 조사).
 *
 * 화면에 보이는 자리만 «화면 글자»로 센다 — 주석·console 기록·DB 값 비교·자료 파일은 빼고 따로 센다.
 *   jsx-text  : <p>안녕</p> 같은 JSX 안의 글자
 *   jsx-attr  : aria-label·placeholder·title·alt 같은 속성 값
 *   jsx-expr  : {조건 ? '가' : '나'} 처럼 JSX 중괄호 안의 문자열
 *   message   : toast·alert·confirm·setError·new Error·throw 에 넘기는 문구
 *   other     : 그 밖의 한글 문자열(자료·비교값 등) — 참고용
 *
 * 시험(`src/shared/i18n/hardcoded-text.test.ts`)과 목록 만들기 도구가 함께 쓴다.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import ts from 'typescript';

export type FindingKind = 'jsx-text' | 'jsx-attr' | 'jsx-expr' | 'message' | 'other';

export interface Finding {
  file: string;
  line: number;
  kind: FindingKind;
  text: string;
}

const HANGUL = /[가-힣]/;
const MESSAGE_CALLS = new Set([
  'toast',
  'alert',
  'confirm',
  'prompt',
  'setError',
  'setMessage',
  'setStatus',
  'setNotice',
  'Error',
]);

function walkFiles(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walkFiles(full, out);
    else if (
      /\.(ts|tsx)$/.test(name) &&
      !/\.(test|spec)\.tsx?$/.test(name) &&
      !name.endsWith('.d.ts')
    )
      out.push(full);
  }
  return out;
}

function calleeName(node: ts.CallExpression | ts.NewExpression): string {
  const expr = node.expression;
  if (ts.isIdentifier(expr)) return expr.text;
  if (ts.isPropertyAccessExpression(expr)) {
    // toast.error(...) → toast,  window.alert → alert
    const left = expr.expression;
    if (ts.isIdentifier(left) && left.text === 'toast') return 'toast';
    if (ts.isIdentifier(left) && left.text === 'console') return 'console';
    return expr.name.text;
  }
  return '';
}

/** 문자열이 어디에 쓰였는지 보고 종류를 정한다. */
function classify(node: ts.Node): FindingKind | 'skip' {
  let cur: ts.Node = node;
  for (let depth = 0; depth < 12 && cur.parent; depth++) {
    const p: ts.Node = cur.parent;
    if (ts.isJsxAttribute(p)) return 'jsx-attr';
    if (ts.isJsxExpression(p)) return ts.isJsxAttribute(p.parent) ? 'jsx-attr' : 'jsx-expr';
    if (ts.isCallExpression(p) || ts.isNewExpression(p)) {
      const name = calleeName(p);
      if (name === 'console') return 'skip';
      if (MESSAGE_CALLS.has(name)) return 'message';
      // t('키') 처럼 사전을 부르는 곳은 이미 번역된다
      if (name === 't') return 'skip';
    }
    if (ts.isThrowStatement(p)) return 'message';
    // 비교값(x === '서울')·switch case 는 화면 글자가 아니다
    if (ts.isBinaryExpression(p) && /^[=!]==?$/.test(p.operatorToken.getText())) return 'skip';
    if (ts.isCaseClause(p)) return 'skip';
    if (
      ts.isBlock(p) ||
      ts.isSourceFile(p) ||
      ts.isFunctionDeclaration(p) ||
      ts.isVariableStatement(p)
    )
      break;
    cur = p;
  }
  return 'other';
}

export function scanFile(file: string, root: string): Finding[] {
  const source = readFileSync(file, 'utf8');
  if (!HANGUL.test(source)) return [];
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const findings: Finding[] = [];
  const rel = relative(root, file);
  const push = (node: ts.Node, kind: FindingKind, text: string) => {
    const { line } = sf.getLineAndCharacterOfPosition(node.getStart(sf));
    findings.push({ file: rel, line: line + 1, kind, text: text.replace(/\s+/g, ' ').trim() });
  };
  const visit = (node: ts.Node) => {
    if (ts.isJsxText(node) && HANGUL.test(node.text)) {
      push(node, 'jsx-text', node.text);
    } else if (
      (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) &&
      HANGUL.test(node.text)
    ) {
      // import 경로·타입 자리는 뺀다
      if (!ts.isImportDeclaration(node.parent) && !ts.isLiteralTypeNode(node.parent)) {
        const kind = classify(node);
        if (kind !== 'skip') push(node, kind, node.text);
      }
    } else if (ts.isTemplateExpression(node)) {
      const raw = node.getText(sf);
      if (HANGUL.test(raw.replace(/\$\{[^}]*\}/g, ''))) {
        const kind = classify(node);
        if (kind !== 'skip') push(node, kind, raw.slice(1, -1));
      }
      return; // 안쪽 조각을 두 번 세지 않는다
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return findings;
}

export function scanSource(root: string, isExcluded: (rel: string) => boolean): Finding[] {
  return walkFiles(join(root, 'src'))
    .filter((f) => !isExcluded(relative(root, f)))
    .flatMap((f) => scanFile(f, root));
}

/** 화면에 보이는 자리인가(목록·시험의 대상). */
export const VISIBLE_KINDS: readonly FindingKind[] = [
  'jsx-text',
  'jsx-attr',
  'jsx-expr',
  'message',
];
