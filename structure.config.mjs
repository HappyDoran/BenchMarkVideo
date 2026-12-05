// 구조 검사의 프로젝트별 정답. 검사 구현은 scripts/check-structure.mjs가 소유한다.
export default {
  scope: '@bmv',
  // workspace → 허용하는 내부 의존. 새 workspace는 여기와 TECH_RULES.md 책임 표에 함께 등록한다.
  graph: {},
  // Node 내장 모듈·서버 런타임을 import하면 안 되는 브라우저·공통 workspace.
  browserOwners: [],
  serverPackages: [],
  forbiddenPaths: [/(^|\/)(\.env(?:\..*)?|\.data|uploads|\.private)(\/|$)/, /\.(db|sqlite|sqlite3)(-|$)/],
  allowedPaths: [/(^|\/)\.env\.example$/],
  // 프로젝트 고유: 사람이 읽는 산출 문서 외에 frontmatter를 두는 루트 설계 문서.
  ruleDocs: ['DESIGN.md'],
  // 프로젝트 고유: 문서 인라인 경로를 저장소 루트 외에 앱 소스 기준으로도 찾는다.
  sourceRoots: ['BenchMarkVideo'],
};
