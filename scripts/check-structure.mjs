import { readFileSync, readdirSync, lstatSync, readlinkSync, existsSync } from 'node:fs';
import { resolve, relative, dirname, join, extname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { builtinModules } from 'node:module';
import ts from 'typescript';

// 프로젝트별 정답은 structure.config.mjs가 소유한다. 이 파일은 검사 방법만 가진다.
export function createChecker(root, config) {
  const { scope = '@local', graph = {}, browserOwners = [], serverPackages = [] } = config;
  const internal = value => value.startsWith(`${scope}/`);
  const packageName = value => value.split('/').slice(0, 2).join('/');
  const manifests = Object.fromEntries(Object.keys(graph).flatMap(owner => {
    const path = join(root, owner, 'package.json');
    if (!existsSync(path)) return [];
    const manifest = JSON.parse(readFileSync(path, 'utf8'));
    return [[manifest.name, manifest]];
  }));
  // 내부 패키지의 subpath는 해당 package.json exports에 공개된 경로만 허용한다.
  const isExported = (name, value) => value === name || Object.hasOwn(manifests[name]?.exports ?? {}, `.${value.slice(name.length)}`);
  const serverRuntime = new Set([...builtinModules, ...serverPackages]);
  const isBrowserOwner = owner => browserOwners.some(prefix => owner === prefix || owner.startsWith(`${prefix}/`));

  function dependencyErrors(owner, dependencies) {
    return Object.keys(dependencies).filter(name => internal(name) && !graph[owner]?.includes(name)).map(name => `${owner}: 허용하지 않는 의존 ${name}`);
  }
  function importErrors(owner, filename, source) {
    const errors = [];
    const tree = ts.createSourceFile(filename, source, ts.ScriptTarget.Latest, true);
    const check = value => {
      if (value.startsWith('.')) {
        const target = resolve(root, dirname(filename), value);
        const boundary = resolve(root, owner);
        if (target !== boundary && !target.startsWith(boundary + '/')) errors.push(`${filename}: workspace 밖 상대 참조 ${value}`);
      }
      if (internal(value)) {
        const name = packageName(value);
        if (!graph[owner]?.includes(name) || !isExported(name, value)) errors.push(`${filename}: 허용하지 않는 내부 참조 ${value}`);
      }
      if (isBrowserOwner(owner) && (value.startsWith('node:') || serverRuntime.has(value.split('/')[0]))) errors.push(`${filename}: 런타임 경계 위반 ${value}`);
    };
    const visit = node => {
      if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) check(node.moduleSpecifier.text);
      if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword || (ts.isIdentifier(node.expression) && node.expression.text === 'require'))) {
        const arg = node.arguments[0];
        if (arg && ts.isStringLiteral(arg)) check(arg.text);
        else errors.push(`${filename}: 동적 모듈 경로를 검토해야 합니다.`);
      }
      ts.forEachChild(node, visit);
    };
    visit(tree);
    return errors;
  }
  return { dependencyErrors, importErrors };
}

const ignored = new Set(['node_modules', '.git', '.next', '.turbo', 'dist', 'storybook-static', 'playwright-report', 'test-results', '.data']);
function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap(name => {
    if (ignored.has(name)) return [];
    const path = join(dir, name);
    const stat = lstatSync(path);
    if (stat.isSymbolicLink()) return [];
    return stat.isDirectory() ? walk(path) : [path];
  });
}
const list = dir => existsSync(dir) ? readdirSync(dir) : [];

export function parseFrontmatter(source) {
  const match = /^---\n([\s\S]*?)\n---\n/.exec(source);
  if (!match) return undefined;
  return Object.fromEntries(match[1].split('\n').map(line => /^([\w-]+):\s*(.*)$/.exec(line)).filter(Boolean).map(([, key, value]) => [key, value.trim()]));
}
// 규범 문서는 종류와 마지막 확인일, skill·역할은 이름과 사용 시점을 frontmatter로 가진다.
const kinds = new Set(['rule', 'design', 'spec', 'guide', 'runbook', 'snapshot', 'history', 'handoff']);
export function frontmatterErrors(root, extraRuleDocs = []) {
  const errors = [];
  const ruleDocs = ['AGENTS.md', 'TECH_RULES.md', 'NEXT_SESSION.md', ...extraRuleDocs].filter(path => existsSync(join(root, path)));
  ruleDocs.push(...walk(join(root, 'docs')).filter(path => extname(path) === '.md').map(path => relative(root, path)));
  for (const path of ruleDocs) {
    const meta = parseFrontmatter(readFileSync(join(root, path), 'utf8'));
    if (!meta?.title || !kinds.has(meta.kind)) errors.push(`${path}: title·kind(${[...kinds].join('|')}) frontmatter가 필요합니다.`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(meta?.last_verified ?? '')) errors.push(`${path}: last_verified(YYYY-MM-DD)가 필요합니다.`);
  }
  for (const name of list(join(root, '.codex/skills'))) {
    const meta = parseFrontmatter(readFileSync(join(root, '.codex/skills', name, 'SKILL.md'), 'utf8'));
    if (meta?.name !== name || !meta.description) errors.push(`.codex/skills/${name}: name(디렉터리와 같음)·description이 필요합니다.`);
  }
  for (const file of list(join(root, '.codex/agents')).filter(name => extname(name) === '.md')) {
    const meta = parseFrontmatter(readFileSync(join(root, '.codex/agents', file), 'utf8'));
    if (meta?.name !== file.replace(/\.md$/, '') || !meta.description) errors.push(`.codex/agents/${file}: name(파일명과 같음)·description이 필요합니다.`);
  }
  return errors;
}

// Claude와 Codex가 같은 skill·역할로 돌게 한다. Claude 쪽은 .codex 원본의 symlink만 두고(위 symlink 검사),
// Codex가 읽는 역할 TOML(.codex/agents/<이름>.toml)은 같은 이름의 md에서 만든 내용과 같아야 한다. 생성 규칙은 공통 작업 틀의 sync와 같다.
export function codexAgentToml(source) {
  const match = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(source);
  const meta = Object.fromEntries((match?.[1] ?? '').split('\n').map(line => /^([\w-]+):\s*(.*)$/.exec(line)).filter(Boolean).map(([, key, value]) => [key, value.trim()]));
  return [`name = ${JSON.stringify(meta.name ?? '')}`, `description = ${JSON.stringify(meta.description ?? '')}`,
    `developer_instructions = ${JSON.stringify((match?.[2] ?? source).trim())}`].join('\n') + '\n';
}
export function parityErrors(root) {
  const errors = [];
  const agents = list(join(root, '.codex/agents'));
  for (const file of agents.filter(name => extname(name) === '.md')) {
    const toml = join(root, '.codex/agents', file.replace(/\.md$/, '.toml'));
    if (!existsSync(toml) || readFileSync(toml, 'utf8') !== codexAgentToml(readFileSync(join(root, '.codex/agents', file), 'utf8'))) errors.push(`.codex/agents/${file}: Codex 역할 TOML이 없거나 md와 다릅니다(공통 작업 틀 sync로 다시 만든다).`);
  }
  for (const file of agents.filter(name => extname(name) === '.toml')) if (!agents.includes(file.replace(/\.toml$/, '.md'))) errors.push(`.codex/agents/${file}: 짝인 md가 없습니다.`);
  for (const [dir, nested] of [['.claude/skills', 'SKILL.md'], ['.claude/agents', '']]) {
    for (const name of list(join(root, dir)).filter(name => !name.startsWith('.'))) {
      const path = join(root, dir, name, nested);
      if (!lstatSync(path, { throwIfNoEntry: false })?.isSymbolicLink() || !readlinkSync(path).includes('.codex/')) errors.push(`${dir}/${name}: Claude 전용 항목입니다. .codex에 원본을 두고 symlink로 연결해야 Codex도 같은 규칙을 씁니다.`);
    }
  }
  return errors;
}

// '버전: X.Y.Z' 줄을 가진 docs/spec 문서는 같은 번호의 기록본이 docs/spec/history에 있고 본문이 같아야 한다.
// 기록본 머리말의 인용(> 첫 단락)과 frontmatter는 비교에서 뺀다.
const body = source => source.replace(/^---\n[\s\S]*?\n---\n\n?/, '');
export function specVersionErrors(root) {
  const errors = [];
  for (const name of list(join(root, 'docs/spec')).filter(name => extname(name) === '.md')) {
    const current = body(readFileSync(join(root, 'docs/spec', name), 'utf8'));
    const version = /^버전: (\d+\.\d+\.\d+)/m.exec(current)?.[1];
    if (!version) continue;
    const record = `docs/spec/history/${name.replace(/\.md$/, '')}_${version}.md`;
    if (!existsSync(join(root, record))) { errors.push(`docs/spec/${name}: 버전 ${version} 기록본(${record})이 필요합니다.`); continue; }
    if (body(readFileSync(join(root, record), 'utf8')).replace(/^> [^\n]*\n\n/, '') !== current) errors.push(`${record}: 현재 문서와 본문이 다릅니다. 문서를 고쳤으면 버전을 올려 새 기록본을 만드세요.`);
  }
  return errors;
}

// 프로젝트 고유: 문서 본문(fenced block 밖)의 인라인 코드 경로가 실제로 있는지 본다. 이 저장소 문서는 링크보다 인라인 경로로 서로를 가리킨다.
// 슬래시가 있으면 저장소 루트 또는 sourceRoots 기준, 없으면 같은 이름의 파일이 어딘가 있으면 통과한다.
export function inlinePathErrors(root, sourceRoots = []) {
  const errors = [];
  const files = walk(root);
  const names = new Set(files.map(path => path.split('/').pop()));
  for (const path of files) {
    const rel = relative(root, path);
    if (extname(path) !== '.md' || /(^|\/)docs\/spec\/history\//.test(rel)) continue;
    const source = readFileSync(path, 'utf8').replace(/```[\s\S]*?```/g, '');
    for (const [, target] of source.matchAll(/`([A-Za-z0-9_./-]+\.(?:swift|md|sh|mjs|pbxproj))`/g)) {
      const found = target.includes('/')
        ? ['', ...sourceRoots].some(base => existsSync(join(root, base, target)))
        : existsSync(join(root, target)) || names.has(target);
      if (!found) errors.push(`${rel}: 없는 경로 참조 ${target}`);
    }
  }
  return [...new Set(errors)];
}

export function checkRepository(root, config) {
  const errors = [];
  const { dependencyErrors, importErrors } = createChecker(root, config);
  for (const owner of Object.keys(config.graph ?? {})) {
    const manifestPath = join(root, owner, 'package.json');
    if (!existsSync(manifestPath)) { errors.push(`${owner}: package.json이 없습니다.`); continue; }
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    errors.push(...dependencyErrors(owner, { ...manifest.dependencies, ...manifest.devDependencies, ...manifest.peerDependencies }));
    for (const path of walk(join(root, owner, 'src'))) {
      // 공통 디자인 시스템 코어 검사기(src/core/check.mjs)는 번들에 들어가지 않고 테스트만 실행하는 Node 도구라 런타임 경계에서 뺀다.
      if (path.endsWith('/src/core/check.mjs')) continue;
      if (/\.[cm]?[jt]sx?$/.test(path)) errors.push(...importErrors(owner, relative(root, path), readFileSync(path, 'utf8')));
    }
  }
  // 도구별 진입 문서·skill·역할은 canonical 파일의 symlink여야 한다.
  const links = [['CLAUDE.md', 'AGENTS.md']];
  for (const owner of Object.keys(config.graph ?? {})) if (existsSync(join(root, owner, 'AGENTS.md'))) links.push([`${owner}/CLAUDE.md`, `${owner}/AGENTS.md`]);
  for (const name of list(join(root, '.codex/skills'))) links.push([`.claude/skills/${name}/SKILL.md`, `.codex/skills/${name}/SKILL.md`]);
  for (const name of list(join(root, '.codex/agents')).filter(name => extname(name) === '.md')) links.push([`.claude/agents/${name}`, `.codex/agents/${name}`]);
  for (const [path, canonical] of links) {
    const absolute = join(root, path);
    if (!existsSync(absolute) || !lstatSync(absolute).isSymbolicLink() || resolve(dirname(absolute), readlinkSync(absolute)) !== resolve(root, canonical)) errors.push(`${path}: ${canonical}의 symlink가 필요합니다.`);
  }
  errors.push(...frontmatterErrors(root, config.ruleDocs), ...specVersionErrors(root), ...inlinePathErrors(root, config.sourceRoots), ...parityErrors(root));
  for (const path of walk(root)) {
    if (extname(path) !== '.md') continue;
    // 기록본은 당시 본문을 그대로 두므로 링크를 검사하지 않는다.
    if (/(^|\/)docs\/spec\/history\/[^/]+_\d+\.\d+\.\d+\.md$/.test(relative(root, path))) continue;
    const source = readFileSync(path, 'utf8').replace(/```[\s\S]*?```/g, '');
    for (const match of source.matchAll(/\]\(([^\s)]+)\)/g)) {
      const target = match[1];
      if (/^(https?:|mailto:|#)/.test(target)) continue;
      const local = decodeURIComponent(target.split('#')[0]);
      if (!existsSync(resolve(dirname(path), local))) errors.push(`${relative(root, path)}: 깨진 문서 링크 ${target}`);
    }
  }
  const tracked = spawnSync('git', ['ls-files', '-z', '--cached'], { cwd: root, encoding: 'utf8' });
  if (tracked.status !== 0) errors.push('Git 추적 파일을 확인하지 못했습니다.');
  for (const path of (tracked.stdout ?? '').split('\0').filter(Boolean)) {
    if ((config.allowedPaths ?? []).some(pattern => pattern.test(path))) continue;
    if ((config.forbiddenPaths ?? []).some(pattern => pattern.test(path))) errors.push(`${path}: 금지 파일 추적`);
  }
  return errors;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = process.cwd();
  const { default: config } = await import(pathToFileURL(join(root, 'structure.config.mjs')).href);
  const errors = checkRepository(root, config);
  if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1; }
  else console.info('구조·의존 경계·symlink·frontmatter·기획서 버전·문서 링크·인라인 경로·추적 파일 검사 통과');
}
