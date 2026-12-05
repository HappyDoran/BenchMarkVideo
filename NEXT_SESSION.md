---
title: 다음 세션 할 일
kind: handoff
last_verified: 2026-12-06
---

# 다음 세션 할 일

다음 세션에서 이어서 할 순서만 적는다. 항목별 상태와 완료 조건은 `docs/spec/gap-analysis.md`(백로그)와 `docs/DEVELOPMENT.md`(검증·매트릭스)가 소유하므로, 끝낸 항목은 그 문서에 기록하고 이 문서에서는 지운다.

## 지금 쓰는 방식

- 혼자 진행, 원격 PR 리뷰 없이 `main`에 직접 커밋한다. 커밋 전 검사는 `.githooks/`(설치 `git config core.hooksPath .githooks`)가 돌린다.
- 단위 테스트는 시뮬레이터 UDID로 실행한다(`docs/DEVELOPMENT.md` 검증 절). 런타임 동작은 iPhone 15 Pro 실기기 없이는 미검증이다.

## 남은 일

### A. 사용자가 직접 확인 (실기기·촬영이 필요)

1. 데모 영상(M2) 촬영 — 3분 이내, 스캔 시작 → 이동하며 미니맵 누적 → 종료 → 2D/3D 결과. 완료 조건은 `docs/spec/gap-analysis.md` M2.
2. 데모 영상 전달 방식(이메일 첨부 또는 외부 링크) 확정.

### B. 다음 세션에서 에이전트가 할 일

1. A가 끝나면 `docs/spec/gap-analysis.md` M2와 판정 요약, `docs/DEVELOPMENT.md` 데모 영상 절을 갱신한다.
