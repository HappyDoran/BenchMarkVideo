---
title: 현재 폴더 구성 스냅샷
kind: snapshot
last_verified: 2026-12-06
---

# 현재 폴더 구성 스냅샷

파일을 추가·이동·삭제하면 이 문서를 같은 커밋에서 갱신한다. 배치 규칙 자체는 `.codex/skills/bmv-mvvm/SKILL.md`가 소유하고, 규칙 위반은 `scripts/check-swift.sh`가 잡는다. 이 문서는 "지금 무엇이 어디 있는가"만 적는다.

```
.
├── AGENTS.md                         # 도구 중립 진입점, 문서 맵, 작업 흐름
├── CLAUDE.md -> AGENTS.md            # Claude용 진입 symlink
├── TECH_RULES.md                     # 스택, 좌표계·동시성 규약, 금지
├── README.md                         # 앱 소개 (기능·스크린샷·기술 스택·간단한 실행 방법)
├── DESIGN.md                         # 설계 판단 근거 (MVVM, 격자, 필터, 스로틀 …)
├── LLM_REPORT.md                     # LLM 활용 리포트
├── NEXT_SESSION.md                   # 다음 세션 할 일 순서 (상태는 소유 문서)
├── docs/
│   ├── AI_AGENT_HARNESS.md           # Agent 작업 지원 체계 설명
│   ├── DEVELOPMENT.md                # 개발·검증 가이드 (체크리스트, 성능, 제약, 검증 명령, 실기기 매트릭스)
│   ├── architecture/folder-structure.md
│   ├── images/                           # README 스크린샷 3장 (스캔 중·전체화면 2D 측정·3D 뷰어, 09-06 데모 프레임)
│   ├── spec/requirements.md              # 요구사항 번호·문서 구성 요약
│   └── spec/gap-analysis.md              # 요구사항 대비 갭 분석·보완 백로그
├── .codex/skills/                    # canonical skill (Codex 진입)
│   ├── bmv-mvvm/SKILL.md             # MVVM 배치·의존·테스트 대상
│   ├── bmv-testing/SKILL.md          # 검증 계층·테스트 필수 대상
│   ├── bmv-structure/SKILL.md        # 파일·폴더·타깃 배치, 의존 경계
│   ├── bmv-doc-policy/SKILL.md       # 문서·skill·역할 생성 판단
│   ├── bmv-review/SKILL.md           # 완료 전 검토
│   ├── bmv-commit/SKILL.md           # 커밋 제목 태그·본문·트레일러 금지
│   ├── bmv-spec-intake/SKILL.md      # 요구사항 정의 수령·개정
│   ├── bmv-backlog/SKILL.md          # 갭 분석 백로그 착수·완료
│   └── bmv-parallel/SKILL.md         # 역할 분해·병렬 실행·병합
├── .claude/skills/bmv-<name>/SKILL.md -> ../../../.codex/skills/bmv-<name>/SKILL.md
├── .codex/agents/bmv-<역할>.md       # canonical 역할 정의 (planner·designer·frontend·backend·prompt-engineer)
├── .claude/agents/bmv-<역할>.md -> ../../.codex/agents/bmv-<역할>.md
├── package.json                      # 구조 검사·harness 테스트 script만 (앱 빌드와 무관). mise.toml·.node-version이 Node·pnpm 버전 고정
├── structure.config.mjs              # 구조 검사의 프로젝트별 정답 (금지 추적 파일, frontmatter 대상, 인라인 경로 기준)
├── scripts/
│   ├── check-structure.mjs           # symlink·frontmatter·문서 링크·인라인 경로·금지 파일 추적 검사
│   ├── check-swift.sh                # MVVM 배치·계층 import·역참조·nonisolated·테스트 배치·SCAN_DIAGNOSTICS 경계
│   ├── check-commit.mjs              # commit-msg 검사 (본문, 제목 작성 주체 태그, AI 트레일러 금지)
│   └── install-hooks.mjs             # pnpm install 때 core.hooksPath를 .githooks로 설정
├── tests/harness/                    # 구조 검사 자체의 위반 탐지 회귀 테스트
├── .githooks/                        # pre-commit(pnpm structure:check·test:harness)·commit-msg(scripts/check-commit.mjs)
├── .github/PULL_REQUEST_TEMPLATE.md  # PR 본문 틀 (검증·인계·검토 체크)
├── BenchMarkVideo.xcodeproj/      # PBXFileSystemSynchronizedRootGroup — 디스크 = 타깃
│   └── xcshareddata/xcschemes/           # 공유 scheme 2개
│       ├── BenchMarkVideo-Development.xcscheme   # Debug + 테스트
│       └── BenchMarkVideo-Production.xcscheme    # Release 실사용
├── BenchMarkVideoTests/           # XCTest 타깃, Model 계층만 대상, 시뮬레이터 실행
│   ├── DepthFrameProcessorTests.swift    # intrinsics 스케일, flipYZ, column-major, heading, 버퍼 필터
│   ├── OccupancyGridTests.swift          # cellIndex, 벽/바닥/천장 분기, bounds, reset
│   ├── MinimapRendererTests.swift        # crop 크기, 정규화 좌표·역변환, 이미지 재사용
│   ├── ScanViewModelTests.swift          # 출력 반영(apply)·이벤트 → 배지 상태·retry·reset·전체화면 전이
│   ├── ScanPipelineTests.swift           # 궤적 stride·게이트, 시작 높이 고정, reset 세대, mesh 스케줄
│   ├── GridExporterTests.swift           # .ply 헤더·벽/바닥 셀 좌표·색·점군 파생
│   ├── VoxelColorStoreTests.swift        # 복셀 색 EMA·성긴 fallback·reset
│   ├── MeshBuilderTests.swift            # 밀도 기반 바닥 추정 (반사 허상 무시)
│   └── ScanDiagnosticsTests.swift         # 진단 창 집계·연속 누적 시간 reset
└── BenchMarkVideo/
    ├── App/
    │   └── BenchMarkVideoApp.swift    # @main. ContentView 진입
    ├── Model/                            # nonisolated, scan.processing 큐 전용
    │   ├── ARSessionManager.swift        # ARSession lifecycle·delegate, 스로틀·게이트(FrameGate), outputs 스트림 소유
    │   ├── ScanPipeline.swift            # ScanOutput 정의. 누적·궤적·스냅샷·mesh 주기·내보내기 (큐 전용)
    │   ├── DepthFrameProcessor.swift     # depth → 월드 점 unprojection, heading (순수 함수)
    │   ├── OccupancyGrid.swift           # 5cm × 400×400 hit 격자, 높이 밴드 필터
    │   ├── MinimapRenderer.swift         # 격자 → CGImage crop, MinimapSnapshot 정의
    │   ├── GridExporter.swift            # 격자 → 점군(GridPointCloud)·.ply 텍스트 (뷰어·내보내기 공용)
    │   ├── MeshBuilder.swift             # 복셀 색 저장소 + ARKit mesh → 정점 색 mesh (3D 뷰어)
    │   └── ScanDiagnostics.swift         # SCAN_DIAGNOSTICS 진단 값·0.5초 집계 창·계측 수집기(signpost·perf 로그)
    ├── ViewModel/                        # MainActor
    │   └── ScanViewModel.swift           # @Observable 상태 허브 — outputs for await, ScanState, 전체화면·측정·세계 창 상태
    ├── View/                             # SwiftUI, ViewModel과 불변 스냅샷만 참조
    │   ├── ContentView.swift             # 화면 조립, 상태바, 제어 버튼, 예외 화면
    │   ├── ExpandedMapView.swift         # 전체화면 2D 세계 창(팬·줌·측정)·3D 뷰어·내보내기 — 상태는 ViewModel
    │   ├── ARPreviewView.swift           # UIViewRepresentable — ARView 생성, 세션 콜백. SCAN_DIAGNOSTICS FPSMonitor(@Observable, 3초 창)
    │   ├── MinimapView.swift             # 미니맵 이미지 + 궤적·마커 Canvas, 전체화면 팬·줌 변환
    │   ├── PointCloudViewerView.swift    # SceneKit 정점 색 mesh/점군 3D 뷰어 (회전·줌·팬·바닥 탭 측정)
    │   ├── MeshTopDownView.swift         # mesh 직교 하향 렌더 — 미니맵 배경 레이어
    │   └── ScanDebugView.swift           # SCAN_DIAGNOSTICS 녹화 진단 패널·격자 비교·구간 마커
    └── Assets.xcassets/
```

## 계층별 책임

| 계층 | 실행 문맥 | 담는 것 | 담지 않는 것 |
| --- | --- | --- | --- |
| `App/` | MainActor | 앱 진입점, 루트 View 선택 | 비즈니스 로직 |
| `Model/` | `scan.processing` 큐 | ARKit 세션 제어·게이트(`ARSessionManager`), 누적·렌더·mesh·내보내기(`ScanPipeline`), 격자, 출력 값 타입(`ScanOutput`) | SwiftUI·UIKit·Observation import, ViewModel 참조 |
| `ViewModel/` | MainActor | UI 상태(`ScanState`, 스냅샷, 경고, 전체화면·측정·세계 창), 출력 스트림 → 상태 변환, Model 제어 호출 | SwiftUI View 타입, 레이아웃, 큐·타이머 |
| `View/` | MainActor | SwiftUI 레이아웃, 사용자 입력 → ViewModel 메서드 | Model 객체 직접 호출, 큐 접근 |

## 현재 예외

- `MinimapSnapshot`·`ScanEvent`·`ScanOutput`·`ColoredMesh`·`GridPointCloud`는 `Model/`에 정의된 값 타입이지만 `View/`·`ViewModel/`이 직접 읽는다. 불변 `Sendable`이므로 허용 (`TECH_RULES.md` 금지 표의 예외 항목).
- `ARPreviewView`는 `ARSession` 타입을 콜백 시그니처에 쓰기 위해 `ARKit`을 import한다. Model 객체를 참조하지는 않는다.
- 테스트는 Model 계층과 `ScanViewModel`(출력 반영·상태 전이)만 대상이다. View 테스트는 없다 — `.codex/skills/bmv-testing/SKILL.md`.
