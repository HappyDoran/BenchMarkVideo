import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
// git과 같은 주석 문자를 쓰고, commit -v의 scissors 아래 diff는 본문에서 제외한다.
const configured = spawnSync('git', ['config', 'core.commentChar'], { encoding: 'utf8' }).stdout?.trim();
const comment = configured?.length === 1 ? configured : '#';
const escaped = comment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const message = readFileSync(process.argv[2], 'utf8')
  .split(new RegExp(`^${escaped} -+ >8 -+$`, 'm'))[0]
  .replace(new RegExp(`^${escaped}.*$`, 'gm'), '').trim();
const fail = text => { console.error(`${text}\n규칙: .codex/skills/bmv-commit/SKILL.md`); process.exitCode = 1; };
if (!/^(Merge|Revert|fixup!|squash!)/.test(message)) {
  if (!/^[^\n]+\n\s*\n\S/.test(message)) fail('커밋 본문에 변경 이유와 검증 결과를 작성하세요.');
  // 프로젝트 규칙: 제목의 작성 주체 태그가 LLM_REPORT.md 역할 구분의 근거라 형식을 강제하고 AI 트레일러를 막는다.
  if (!/^(feat|fix|refactor|docs|chore|test): .+ \[(llm|human|llm\+human)\]$/.test(message.split('\n')[0])) fail("제목은 '<type>: <요약> [llm|human|llm+human]' 형식이어야 합니다 (type: feat|fix|refactor|docs|chore|test).");
  if (/^(Co-Authored-By|Claude-Session):/im.test(message)) fail('AI 트레일러(Co-Authored-By, Claude-Session)는 쓰지 않습니다. 작성 주체는 제목 태그로만 표기합니다.');
}
