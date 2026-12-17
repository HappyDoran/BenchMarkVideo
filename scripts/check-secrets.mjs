import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
// 비밀 값 형식 검사. 기본은 stage한 변경의 더한 줄(pre-commit), --all은 추적 중인 파일 전체(CI·pnpm check).
// 형식이 분명한 것만 잡는다. 일부러 넣은 예시 줄은 같은 줄에 `secret-scan:allow`를 적는다.
export const PATTERNS = [
  ['개인 키', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['AWS 액세스 키', /\bAKIA[0-9A-Z]{16}\b/],
  ['GitHub 토큰', /\b(gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{40,})/],
  ['Slack 토큰·웹훅', /\bxox[abprs]-[A-Za-z0-9-]{10,}|hooks\.slack\.com\/services\/[A-Za-z0-9/]+/],
  ['Discord 웹훅', /discord(?:app)?\.com\/api\/webhooks\/\d+\/[\w-]+/],
  ['AI API 키', /\bsk-(?:ant-|proj-)?[A-Za-z0-9_-]{32,}/],
  ['Google API 키', /\bAIza[0-9A-Za-z_-]{35}\b/],
  ['Telegram 봇 토큰', /\b\d{8,10}:AA[A-Za-z0-9_-]{33}\b/],
];

export function findSecrets(lines) {
  const found = [];
  for (const { file, line, text } of lines) {
    if (text.includes('secret-scan:allow')) continue;
    for (const [name, pattern] of PATTERNS) if (pattern.test(text)) found.push(`${file}:${line}: ${name}`);
  }
  return found;
}

const git = args => spawnSync('git', args, { encoding: 'utf8', maxBuffer: 1 << 28 }).stdout ?? '';

function stagedLines() {
  const lines = [];
  let file = null;
  let line = 0;
  for (const row of git(['diff', '--cached', '-U0', '--no-color', '--diff-filter=ACMR']).split('\n')) {
    if (row.startsWith('+++ ')) file = row.slice(6);
    else if (row.startsWith('@@')) line = Number(/\+(\d+)/.exec(row)?.[1] ?? 0);
    else if (row.startsWith('+') && file) lines.push({ file, line: line++, text: row.slice(1) });
  }
  return lines;
}

function trackedLines() {
  return git(['ls-files', '-z']).split('\0').filter(Boolean).flatMap(file => {
    let text;
    try { text = readFileSync(file, 'utf8'); } catch { return []; } // 지워졌거나 링크가 끊긴 파일
    if (text.includes('\0')) return []; // 바이너리
    return text.split('\n').map((t, i) => ({ file, line: i + 1, text: t }));
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const found = findSecrets(process.argv.includes('--all') ? trackedLines() : stagedLines());
  if (found.length) {
    console.error(`비밀 값으로 보이는 줄이 있다. 값을 빼고 환경 변수·비밀 파일로 옮긴다(예시라면 같은 줄에 secret-scan:allow):\n  ${found.join('\n  ')}`);
    process.exitCode = 1;
  }
}
