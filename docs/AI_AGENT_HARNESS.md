---
title: AI Agent 작업 지원 체계
kind: design
last_verified: 2026-12-06
---

# AI Agent 작업 지원 체계

Agent가 과거 대화 없이 작업을 시작해 사실을 찾고, 변경을 검증하고, 근거를 남기게 하는 장치의 설계와 자동 검증 범위를 소유한다. 다른 사실은 AGENTS.md 문서 맵의 소유자가 가진다. Claude Code와 Codex가 같은 본문을 읽는다.

```
AGENTS.md (= CLAUDE.md)  →  작업 범위·완료 조건 확인  →  소유 문서 선택
  →  실제 코드·빌드 설정 확인  →  작업 유형별 skill 적용  →  코드·소유 문서 변경
  →  docs/DEVELOPMENT.md 검증(단위 테스트·컴파일·pnpm check·실기기)  →  review
  →  LLM 제안 기각·수정은 LLM_REPORT.md에 즉시  →  커밋 본문에 이유·검증 보존  →  NEXT_SESSION.md  →  다음 세션
```

## 도입 배경

단일 타깃 SwiftUI 앱이지만 다음 문제가 실제로 발생했다.

- LLM이 자신 있게 틀리는 영역(좌표 변환, column-major, intrinsics 기준 해상도, `ARView.session` 소유권, 암묵 import)이 있고, 규약을 문서로 고정하지 않으면 세션마다 같은 실수를 반복한다(`LLM_REPORT.md` 사례 1~3).
- 실기기가 없으면 런타임을 검증할 수 없다. "검증했다"와 "컴파일됐다"를 구분해 보고하지 않으면 미검증 코드가 통과로 기록된다.
- 규약·실행 명령·설계 근거·LLM 리포트가 한 파일에 섞이면 일부만 갱신되어 충돌한다.
- 기능 단위 폴더링에서는 View가 Model 객체를 직접 호출하는 위반이 리뷰에서 걸리지 않았다(`LLM_REPORT.md` 사례 4). 격리 규칙을 폴더 규칙으로 바꿔 기계 검사로 옮겼다.

## 진입점과 skill

진입점은 AGENTS.md다. skill은 `.codex/skills/<name>/SKILL.md`, 역할 정의는 `.codex/agents/<name>.md`가 canonical이며 `.claude/` 아래는 symlink만 둔다. 루트 규범 문서(AGENTS.md, TECH_RULES.md, NEXT_SESSION.md, DESIGN.md)와 `docs/` 아래 문서는 `title`, `kind`(`rule|design|spec|guide|runbook|snapshot|history|handoff`), `last_verified` frontmatter를 둔다. 사람이 읽는 산출 문서 README.md·LLM_REPORT.md는 frontmatter를 두지 않는다.

| skill | 적용 시점 |
|---|---|
| bmv-structure | 파일·폴더·타깃 배치, 의존 변경 |
| bmv-doc-policy | 문서·skill·agent 생성·변경 |
| bmv-testing | 모든 코드 변경(검증 계층·테스트 필수 대상) |
| bmv-review | 완료 전, 리뷰 요청 |
| bmv-commit | 커밋·푸시(제목 작성 주체 태그·본문·트레일러 금지) |
| bmv-mvvm | Swift 파일 배치·계층 의존·테스트 대상 판단 |
| bmv-spec-intake | 요구사항 정의 수령·개정 |
| bmv-backlog | 기능 착수·완료, 다음 작업 선택 |
| bmv-parallel | 여러 역할로 나누는 작업, 병렬 실행·병합 |

## 역할과 소유 범위

혼자 진행하며 작업을 역할 관점으로 나눈다. 역할의 공통 행동은 `.codex/agents/bmv-<역할>.md`가 소유하고, 이 표는 각 역할이 쓸 수 있는 경로를 소유한다. 표 밖 경로가 필요하면 소유 역할에 요청한다. 실행 방식과 병합은 bmv-parallel을 따른다.

| 역할 | agent | 쓰기 범위 | 주 입력 |
|---|---|---|---|
| 기획(사업 포함) | bmv-planner | docs/spec/requirements.md, docs/spec/gap-analysis.md | 사용자 결정, 시장·경쟁 조사 |
| 디자인 | bmv-designer | BenchMarkVideo/Assets.xcassets, BenchMarkVideo/View의 색·간격·레이아웃 | 요구사항의 화면·흐름 |
| 프론트엔드 | bmv-frontend | BenchMarkVideo/View, BenchMarkVideo/ViewModel, BenchMarkVideoTests(ViewModel) | 완료 조건, Model 공개 API |
| 백엔드 | bmv-backend | BenchMarkVideo/Model, BenchMarkVideo/App, BenchMarkVideoTests(Model), DESIGN.md 파이프라인 파라미터 | 요구사항, TECH_RULES.md |
| AI 프롬프트 | bmv-prompt-engineer | 없음(앱에 모델 호출이 생기면 경로를 먼저 등록) | AI 처리 요구 |

이 앱은 디자인 시스템 패키지 없이 SwiftUI View 안에서 색·간격을 정하므로 디자인과 프론트가 같은 View 파일을 쓴다. 둘은 병렬로 돌리지 않고 순서대로 진행한다. README.md·docs/DEVELOPMENT.md·TECH_RULES.md·AGENTS.md·LLM_REPORT.md·검사 스크립트 같은 공통 파일은 변경한 역할이 자기 사실만 고치고, 겹치는 변경은 병합 담당이 정리한다.

## 자동 검사와 한계

`pnpm check`가 구조 검사와 harness 테스트를 실행한다. 명령과 실행 방법은 docs/DEVELOPMENT.md 검증 절이 소유한다.

| 검사 | 범위 |
|---|---|
| `scripts/check-structure.mjs` + `structure.config.mjs` | `CLAUDE.md`·`.claude` skill·agent symlink, 규범 문서(`DESIGN.md` 포함)와 skill·agent frontmatter, `버전:` 줄을 가진 기획 문서와 `docs/spec/history` 기록본 일치, 문서 상대 링크, 문서 인라인 코드 경로(`*.swift`·`*.md`·`*.sh`·`*.mjs`·`*.pbxproj`, fenced block 밖)의 실제 존재, 금지 파일 추적 |
| `scripts/check-swift.sh` | 모든 앱 `.swift`가 `App/ Model/ ViewModel/ View/` 바로 아래, Model의 UI 프레임워크 import·상위 계층 참조·`nonisolated` 누락, ViewModel의 `SwiftUI`·`UIKit`·`AppKit`·`RealityKit` import·View 참조, View의 Model 객체(class·actor와 처리 단계 enum `DepthFrameProcessor`·`MinimapRenderer`·`GridExporter`) 참조·`DispatchQueue` 사용, 테스트 파일 `<Type>Tests.swift` 배치·View 미참조·`ScanViewModel`은 자기 테스트 파일에서만, 필수 Model 테스트 4종, `SCAN_DIAGNOSTICS`의 project Debug 단일 정의·Release 미정의 |
| `tests/harness/` | 위 두 검사 자체의 위반 탐지 회귀 |

View·ViewModel 타입과 Model 객체 목록은 각 폴더의 최상위 선언에서 자동으로 모은다. `pnpm install`의 `prepare`가 `core.hooksPath`를 `.githooks`로 설정하며 pre-commit은 구조 검사와 harness 테스트, commit-msg는 본문 존재와 이 저장소의 프로젝트 규칙(제목 `<type>: <요약> [llm|human|llm+human]`, AI 트레일러 금지)을 검사한다. `Merge`·`Revert`·`fixup!`·`squash!` 제목은 건너뛴다. 단위 테스트와 컴파일은 시간이 걸려 hook에 넣지 않는다.

CI는 두지 않는다. 혼자 `main`에 직접 커밋하고 원격 PR 리뷰가 없어 hook이 같은 검사를 이미 강제하며, 작업 틀의 swift-mvvm 구성도 CI를 생성하지 않는다. `xcodebuild test`까지 돌리려면 macOS runner가 필요하다. 도입 조건은 아래 확장 조건 표에 있다.

검사는 grep·정규식 기반이다. Markdown 본문의 의미, `last_verified`의 진실성, 간접 참조, 큐 밖에서의 상태 접근, 역할 쓰기 범위 준수는 검사하지 않으며 `TECH_RULES.md` 금지 표와 리뷰가 담당한다. hook은 `--no-verify`로 우회할 수 있다.

## 확장 조건

| 후보 | 도입 조건 | 기대 효과 |
|---|---|---|
| CI(macOS runner에서 `pnpm check` + `xcodebuild test` + 실기기 타깃 컴파일) | 원격 저장소에서 PR 리뷰 시작 | merge 전 기계 검사 |
| Feature 상위 폴더 | 화면 셋 이상 + 공유 상태 | 계층 폴더 비대화 방지 |
| ADR | 같은 결정이 두 번 이상 번복 | 대안·rollback 조건 보존 |
| 실기기 튜닝 로그 | 파라미터 조정 세 번 이상 | 튜닝 이력 추적 |

후보 도입 시 먼저 기존 소유 문서에 넣을 수 있는지 판단하고(`bmv-doc-policy`), 새 문서가 필요하면 AGENTS.md 문서 맵에 등록한다.
