---
title: AI Agent 작업 지원 체계
kind: design
last_verified: 2026-12-06
---

# AI Agent 작업 지원 체계

## 목적과 범위

이 문서는 이 저장소에 구현된 AI Agent 친화 문서 구조와 검증 체계를 설명한다. Agent가 과거 대화 없이 작업을 시작해 필요한 사실을 찾고, 실제 코드를 확인하고, 변경을 검증하고, 다음 세션에 근거를 남기는 운영 방식을 연결한다. Claude Code와 Codex 둘 다 같은 본문을 읽는다.

이 체계는 긴 프롬프트 하나가 아니라 다음 피드백 루프다.

```
저장소 진입 (AGENTS.md / CLAUDE.md)
  → 작업 범위와 완료 조건 확인
  → 사실의 소유 문서 선택 (문서 맵)
  → 실제 코드·빌드 설정으로 현재 상태 확인
  → 작업 유형에 맞는 skill 적용
  → 코드·소유 문서 변경
  → 단위 테스트 + 컴파일 + scripts/check-structure.sh + 실기기 수동 확인
  → LLM 제안 기각·수정 사례를 LLM_REPORT.md에 즉시 기록
  → 커밋 본문에 결정 이유와 검증 증거 보존 (commit-msg·pre-commit hook이 형식·구조 검사 강제)
  → NEXT_SESSION.md에 다음 순서만 남김
  → 다음 세션이 갱신된 현재 사실에서 다시 시작
```

대상 독자: 과거 대화 없이 시작하는 Agent, 프로젝트를 검토하는 사람, 좌표계·동시성 규약을 건드리는 작업자.

## 도입 배경

단일 타깃 SwiftUI 앱이지만 다음 문제가 실제로 발생했다.

- LLM이 자신 있게 틀리는 영역(좌표 변환, column-major, intrinsics 기준 해상도, `ARView.session` 소유권, 암묵 import)이 있고, 규약을 문서로 고정하지 않으면 세션마다 같은 실수를 반복한다 (`LLM_REPORT.md` 사례 1~3).
- 실기기가 없으면 런타임을 검증할 수 없다. "검증했다"와 "컴파일됐다"를 구분해 보고하지 않으면 미검증 코드가 통과로 기록된다.
- 규약·실행 명령·설계 근거·LLM 리포트가 `CLAUDE.md` 한 파일에 섞이면 일부만 갱신되어 충돌한다.
- 기능 단위 폴더링에서는 View가 Model 객체를 직접 호출하는 위반이 리뷰에서 걸리지 않았다 (`LLM_REPORT.md` 사례 4).

이를 해결하기 위한 원칙:

1. 진입점은 짧은 라우터로 유지한다.
2. 사실 하나에 소유 문서 하나.
3. 규약(TECH_RULES)과 근거(DESIGN)와 절차(skill)를 분리한다.
4. 기계적으로 판정 가능한 규칙은 스크립트로 옮긴다.
5. 구현되지 않은 문서는 만들지 않고 도입 조건만 둔다.
6. 구조적 결정의 과거 이유는 커밋 본문이, LLM 기각·수정 이력은 `LLM_REPORT.md`가 소유한다.

커밋 전 검사는 git hooks(`.githooks/`)로 로컬에서 강제하고, PR을 열 때 쓰는 본문 틀은 `.github/PULL_REQUEST_TEMPLATE.md`에 둔다. 단일 타깃·단독 작업이라 CI는 아직 두지 않는다. 도입 조건은 아래 확장 조건 표에 있다.

## 권위와 사실 판정 순서

1. 실행 가능한 계약 — 소스 코드, `project.pbxproj` 빌드 설정, `scripts/check-structure.sh`.
2. `TECH_RULES.md`.
3. `AGENTS.md` 문서 맵의 소유 문서.
4. `AGENTS.md`의 작업 흐름과 절대 금지.

문서가 구현과 다르면 구현이 현재 상태다. 계약을 의도적으로 바꾸는 작업은 코드와 소유 문서를 같은 커밋에서 갱신한다. 문서별 소유 사실과 갱신 트리거는 `AGENTS.md` 문서 맵이, 파일 위치는 `docs/architecture/folder-structure.md`가 소유한다 — 여기 복사하지 않는다.

## Canonical과 도구별 진입

```
Codex   → AGENTS.md → .codex/skills/<skill>/SKILL.md
Claude  → CLAUDE.md (symlink) → AGENTS.md → .claude/skills/<skill>/SKILL.md (symlink) → .codex/skills/<skill>/SKILL.md
```

복사본은 두지 않는다. `scripts/check-structure.sh`가 두 symlink가 정확한 대상을 가리키는지 검사한다.

## Skill별 역할

| Skill | 적용 대상 | 판단 내용 |
| --- | --- | --- |
| `mvvm-architecture` | 파일 추가·이동, 새 화면, 새 파이프라인 단계 | 계층, 허용 import·참조, 이름, 확장 조건 |
| `test-policy` | 모든 코드 변경 | 단위 테스트 필수 대상, 컴파일·구조 검사·실기기 매트릭스 선택 |
| `git-commit` | 커밋 | 제목 태그, 본문 항목, 트레일러 금지 |
| `parallel` | 여러 역할로 나누는 작업, 병렬 실행·병합 | 역할별 분해, 실행 방식, worktree 격리, 병합 순서 |

## 역할과 소유 범위

혼자 진행하며 작업을 역할 관점으로 나눈다. 역할의 공통 행동은 `.codex/agents/bmv-<역할>.md`가 소유하고, 이 표는 각 역할이 쓸 수 있는 경로를 소유한다. 표 밖 경로가 필요하면 소유 역할에 요청한다. 실행 방식과 병합은 `parallel` skill을 따른다.

| 역할 | agent | 쓰기 범위 | 주 입력 |
|---|---|---|---|
| 기획(사업 포함) | `bmv-planner` | `docs/spec/requirements.md`, `docs/spec/gap-analysis.md` | 사람 결정, 시장·경쟁 조사 |
| 디자인 | `bmv-designer` | `BenchMarkVideo/Assets.xcassets`, `BenchMarkVideo/View/`의 색·간격·레이아웃 | 요구사항의 화면·흐름 |
| 프론트엔드 | `bmv-frontend` | `BenchMarkVideo/App/`, `BenchMarkVideo/View/`, `BenchMarkVideo/ViewModel/` | 완료 조건, Model 공개 API |
| 백엔드 | `bmv-backend` | `BenchMarkVideo/Model/`, `BenchMarkVideoTests/`, `DESIGN.md` 파이프라인 파라미터 | 요구사항, `TECH_RULES.md` |
| AI 프롬프트 | `bmv-prompt-engineer` | 없음(앱에 모델 호출이 생기면 경로를 먼저 등록) | AI 처리 요구 |

디자인과 프론트는 같은 View 파일을 쓰므로 순서대로 진행한다. README.md·docs/DEVELOPMENT.md·TECH_RULES.md·AGENTS.md·검사 스크립트 같은 공통 파일은 변경한 역할이 자기 사실만 고치고, 겹치는 변경은 병합 담당이 정리한다.

## 작업 흐름

1. **범위 분리.** 동작 변경 / 구조 변경 / 파라미터 튜닝 / 문서 변경 중 무엇인지, 실기기 확인이 필요한지.
2. **문서 선택.** `AGENTS.md` 작업 유형별 필독 표에 따라 소유 문서만 읽는다.
3. **구현 근거 조사.** 문서보다 코드 우선. 상수 값은 `Model/` 파일의 `static let`이 정본.
4. **계층 결정.** `mvvm-architecture`로 위치를 정하고, `test-policy`로 검증 계층을 정한다.
5. **코드·문서 동시 변경.** 파라미터가 바뀌면 `DESIGN.md`, 파일이 옮겨지면 `folder-structure.md`, LLM 제안을 고쳤으면 `LLM_REPORT.md`.
6. **검증.** `xcodebuild test`, 컴파일, `scripts/check-structure.sh`, 런타임 변경 시 실기기 매트릭스.
7. **커밋.** `git-commit` 규칙. 검증 결과와 미검증 항목을 본문에.
8. **인계.** 세션을 끝낼 때 `NEXT_SESSION.md`에 다음 순서(사용자 확인 / 에이전트 할 일)만 남기고 끝낸 항목은 지운다. 상태와 완료 조건은 소유 문서가 가진다.

## 자동 검증 체계

`scripts/check-structure.sh`가 검사하는 것:

| 범주 | 검사 |
| --- | --- |
| 문서 | 필수 문서 존재(`NEXT_SESSION.md` 포함), 에이전트용 문서 frontmatter(`title`, `kind`(인계 문서는 `handoff`), `last_verified`; 산출 문서 `README.md`·`LLM_REPORT.md` 제외), 문서 안 인라인 코드 경로(`*.swift`, `*.md`, `*.sh`)의 실제 존재 |
| 진입점·빌드 경계 | `CLAUDE.md → AGENTS.md` symlink, `.claude/skills/<n>/SKILL.md → .codex/skills/<n>/SKILL.md` symlink, skill frontmatter `name` 일치, 고아 symlink 없음, `SCAN_DIAGNOSTICS`는 project Debug 한 곳에만 정의·Release 정의 금지 |
| 배치 | 모든 앱 `.swift`가 `App/ Model/ ViewModel/ View/` 아래. 테스트는 `BenchMarkVideoTests/<Type>Tests.swift`, Model 네 타입(`ScanPipeline` 포함)의 테스트 파일 존재, View·ViewModel 미참조 |
| 계층 규칙 | `Model/`: `SwiftUI`·`UIKit`·`Observation` import 금지, ViewModel·View 타입 참조 금지, 최상위 타입 `nonisolated` 명시. `ViewModel/`: `SwiftUI`·`UIKit`·`RealityKit` import 금지, View 타입 참조 금지. `View/`: Model 객체 타입 참조 금지, `DispatchQueue` 사용 금지 |

View·ViewModel 타입과 Model 객체(class·actor) 목록은 각 폴더의 최상위 선언에서 자동으로 모은다(처리 단계 enum `DepthFrameProcessor`·`MinimapRenderer`·`GridExporter`는 Model 객체 목록에 고정으로 더함). ### git hooks

클론 후 한 번 `git config core.hooksPath .githooks`로 설치한다(`docs/DEVELOPMENT.md` 검증 절). Node 도구 없이 셸만 쓴다.

| hook | 검사 |
| --- | --- |
| `pre-commit` | `scripts/check-structure.sh` 실행, 실패하면 커밋 중단 |
| `commit-msg` | 제목 `<type>: <요약> [<주체>]`(주체 `llm`·`human`·`llm+human`), 본문 존재, `Co-Authored-By`·`Claude-Session` 트레일러 금지 (`git-commit` skill). `Merge`·`Revert`·`fixup!`·`squash!` 제목은 건너뜀 |

단위 테스트와 컴파일은 시간이 걸려 hook에 넣지 않는다. 검사는 grep 기반이다. 간접 참조, 의미적 위반, 큐 밖에서의 상태 접근은 잡지 못한다 — 그것은 `TECH_RULES.md` 금지 표와 리뷰가 담당한다.

## 현재 한계

- CI가 없다. 구조 검사와 커밋 메시지 검사는 hook이 강제하지만 hook은 클론마다 설치해야 하고 `--no-verify`로 우회된다. 단위 테스트·컴파일은 `git-commit` skill의 절차에 의존한다.
- 단위 테스트는 Model 계층만 대상이다. ViewModel 상태 전이와 세션 lifecycle은 실기기 수동에 의존한다.
- 실기기 검증 결과는 커밋 본문과 `docs/DEVELOPMENT.md` 매트릭스 형식에 의존한다. 별도 로그 문서는 없다.
- `last_verified`는 사람이 적는 날짜이며 만료 검사는 없다.
- 문서 경로 검사는 인라인 코드의 확장자 있는 경로만 본다. 폴더 표기와 fenced code block 안은 검사하지 않는다.

## 확장 조건

| 후보 | 도입 조건 | 기대 효과 |
| --- | --- | --- |
| ViewModel 테스트 | `ScanViewModel.handle` 분기가 셋을 넘을 때 | 상태 전이 회귀 고정 |
| CI (`xcodebuild test` + 컴파일 + 구조 검사) | 원격 저장소에서 PR 리뷰 시작 | merge 전 기계 검사 |
| Feature 상위 폴더 | 화면 셋 이상 + 공유 상태 | 계층 폴더 비대화 방지 |
| ADR | 같은 결정이 두 번 이상 번복 | 대안·rollback 조건 보존 |
| 실기기 튜닝 로그 | 파라미터 조정 세 번 이상 | 튜닝 이력 추적 |

후보 도입 시 먼저 기존 소유 문서에 넣을 수 있는지 판단하고, 새 문서가 필요하면 `AGENTS.md` 문서 맵에 등록한다.
