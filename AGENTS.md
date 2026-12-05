---
title: 저장소 작업 규범
kind: rule
last_verified: 2026-12-06
---

# BenchMarkVideo

LiDAR(sceneDepth) 기반 실시간 공간 스캔 + top-down occupancy grid 미니맵 iOS 앱(SwiftUI 단일 타깃, MVVM 계층 폴더링). 필수·선택 요구사항 구현과 실기기 검증을 마쳤고 제출용 데모 영상만 남았다.

이 문서는 저장소 규칙의 도구 중립 진입점이며 규칙 본문은 아래 소유 문서가 가진다. `CLAUDE.md`는 이 파일의 symlink이고 Claude skill·agent도 `.codex/` canonical 파일의 symlink다. 본문을 복사하지 않는다.

## 권위 순서 (충돌 시 위가 이긴다)

1. 실행 가능한 계약: 소스 코드, `BenchMarkVideo.xcodeproj/project.pbxproj` 빌드 설정, 구조 검사(`scripts/check-structure.mjs`·`scripts/check-swift.sh`), 테스트. 문서가 코드와 다르면 코드가 현재 사실이고 문서를 고친다.
2. `TECH_RULES.md`: 기술 선택, 좌표계·동시성 규약, 신뢰 경계, 구현 금지.
3. 아래 문서 맵의 소유 문서.
4. 이 문서의 절대 금지와 작업 흐름.

요구는 기획 문서가 정하며 코드가 요구와 다르면 요구를 낮추지 않고 구현 차이로 보고한다. 계약을 바꾸면 코드와 소유 문서를 같은 변경에서 함께 바꾼다.

## 문서 맵 (사실 하나당 소유 문서 하나)

| 사실 | 소유 문서 | 갱신을 유발하는 변경 |
|---|---|---|
| 요구사항 번호(R1~R4)·선택 항목·문서 구성·필수 조건 | [requirements.md](docs/spec/requirements.md) | 요구사항 정의 개정, 해석 변경 |
| 요구사항 대비 현재 상태·보완 백로그·우선순위 | [gap-analysis.md](docs/spec/gap-analysis.md) | 항목 착수·완료, 실기기 검증으로 판정 변경, 결정 확정 |
| 기술 선택·좌표계 규약·동시성 규약·신뢰 경계·구현 금지 | [TECH_RULES.md](TECH_RULES.md) | 프레임워크 변경, 좌표·큐 규칙 변경, 금지 패턴 추가 |
| 서비스 소개(사용자 관점 기능·스크린샷·기술 스택) | [README.md](README.md) | 사용자에게 보이는 기능·화면 변경 |
| 실행·검증 명령, 요구사항 구현 체크리스트, 성능 측정 결과, 알려진 버그·제약, 진단 패널, 실기기 수동 검증 매트릭스 | [개발 가이드](docs/DEVELOPMENT.md) | 명령·구현 범위·요구사항 상태·검증 절차 변경 |
| 설계 판단 근거(MVVM 채택, 시각화 방식, 격자·스로틀·필터 파라미터), 참고 영상과의 차이(11절) | [DESIGN.md](DESIGN.md) | 구조 판단 또는 파이프라인 파라미터 변경 |
| LLM 활용 기록(도구, 역할 구분, 기각·수정 사례, 프롬프트) | [LLM_REPORT.md](LLM_REPORT.md) | LLM 제안을 기각·수정한 즉시 |
| 현재 폴더·파일 책임 스냅샷 | [folder-structure.md](docs/architecture/folder-structure.md) | 파일 추가·이동·삭제 |
| 다음 세션에 이어서 할 순서(상태는 상태 소유 문서) | [NEXT_SESSION.md](NEXT_SESSION.md) | 세션 종료 시 다음 할 일 변경 |
| 작업 지원 체계·검사 범위와 한계 | [AI_AGENT_HARNESS.md](docs/AI_AGENT_HARNESS.md) | 진입점·skill·역할·검사 흐름 변경 |
| 구조적 결정의 이유와 검증 결과 | Git 커밋 본문 | 구조 규칙 도입, 예외 승인, 동작 변경 |

새 문서는 `bmv-doc-policy`를 통과한 뒤에만 만들고 이 표에 한 줄 추가한다.

## 작업 유형별 필독

| 작업 | 시작 전 읽는 것 |
|---|---|
| 모든 코드 변경 | TECH_RULES.md, `bmv-testing` |
| 파일·폴더·타깃 배치, 의존 변경 | `bmv-structure`, docs/architecture/folder-structure.md |
| 문서·skill·agent 변경 | docs/AI_AGENT_HARNESS.md, `bmv-doc-policy` |
| Swift 파일 추가·이동, 새 화면·Model 처리 단계 | TECH_RULES.md, `bmv-mvvm` |
| 파이프라인 파라미터(격자·스로틀·높이 밴드·샘플링) 튜닝 | DESIGN.md, TECH_RULES.md 좌표계 절 |
| 요구사항 정의 수령·개정 | `bmv-spec-intake` |
| 기능 착수·완료, 실기기 검증 결과 반영, 다음 작업 선택 | docs/spec/gap-analysis.md, docs/DEVELOPMENT.md 체크리스트·매트릭스, `bmv-backlog` |
| 역할을 지정받은 작업 | `.codex/agents/bmv-<역할>.md`, docs/AI_AGENT_HARNESS.md 역할 표 |
| 여러 역할로 나누는 작업 | `bmv-parallel` |
| 완료 전 / 커밋·푸시 | `bmv-review` / `bmv-commit` |

## 절대 금지

- 검증하지 않은 결과를 통과로, 모의 데이터를 실제 연동으로 보고하지 않는다. 실행하지 못한 검증은 못 했다고 적는다.
- 비밀정보·원문·개인 자료·로컬 DB를 커밋하거나 클라이언트 번들·로그·URL에 노출하지 않는다.
- 파일·브랜치 삭제, 이력 재작성(`push --force`, `reset --hard`), 원격 리소스 변경은 사용자 승인 없이 하지 않는다.
- 빈 문서·TBD 자리 문서·과제용 프롬프트 기록을 만들지 않는다.
- 문서와 사용자 문구는 한국어로 쓴다. 코드 식별자·프레임워크 용어는 원문을 유지한다.
- sceneDepth는 시뮬레이터에서 nil이므로 런타임 동작은 실기기(iPhone 15 Pro) 확인 없이는 "미검증"이다. 단위 테스트와 컴파일만 시뮬레이터에서 통과로 적는다.
- LLM 제안을 기각·수정한 사례를 몰아 쓰지 않는다. 발생 즉시 `LLM_REPORT.md`에 추가한다.
- 커밋 메시지에 `Co-Authored-By`, `Claude-Session` 등 AI 트레일러를 넣지 않는다. 작성 주체는 제목의 `[llm]`/`[human]`/`[llm+human]` 태그로만 표기한다(commit-msg hook이 강제).

## 로컬 함정

- Xcode 26 신규 프로젝트는 `MemberImportVisibility`가 켜져 있어 암묵 import에 의존하면 컴파일이 실패한다. 쓰는 모듈은 명시적으로 import한다.
- `project.pbxproj`는 `PBXFileSystemSynchronizedRootGroup`이라 디스크에서 파일을 옮기면 타깃에 그대로 반영된다. 파일 추가·이동 때문에 pbxproj를 손으로 고치지 않는다.
- 한글 IME 오타로 타깃명이 바뀐 이력이 있다(`핻`). pbxproj가 diff에 잡히면 의도한 변경인지 확인한다.

## 작업 흐름

1. 작업 범위와 완료 조건을 확인한다. 동작 변경·구조 변경·파라미터 튜닝·문서 변경 중 무엇인지, 실기기 확인이 필요한지 나눈다.
   기능 작업은 docs/spec/gap-analysis.md의 가장 앞선 미완료 항목에서 시작하고 끝나면 상태를 갱신한다.
2. 변경 범위의 소유 문서만 읽고 실제 코드·설정으로 현재 상태를 확인한다.
3. 코드와 소유 문서를 함께 바꾸고 frontmatter의 `last_verified`를 갱신한다.
4. docs/DEVELOPMENT.md의 검증(단위 테스트, 컴파일, `pnpm check`, 런타임 변경 시 실기기 매트릭스)을 실행하고 `bmv-review`를 적용한다.
5. 완료 보고와 커밋 본문에 실행한 검증과 실행하지 못한 검증을 구분해 적는다(`bmv-commit`).
6. 세션을 끝낼 때 NEXT_SESSION.md에 다음 순서만 남기고 끝낸 항목은 지운다.
