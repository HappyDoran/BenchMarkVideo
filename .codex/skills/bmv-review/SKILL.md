---
name: bmv-review
description: 변경 완료 전 코드·문서·검증을 검토하거나 리뷰 요청을 받을 때 적용한다.
---

# bmv-review

1. git diff로 범위를 확인하고 `docs/spec/requirements.md`의 해당 요구(R 번호)·`docs/spec/gap-analysis.md` 완료 조건과 비교한다.
2. `docs/AI_AGENT_HARNESS.md` 역할·소유 범위 표 기준으로 변경이 작업자의 쓰기 범위 안인지 확인한다.
3. 변경이 건드린 경계를 본다: `TECH_RULES.md` 좌표계 규약(intrinsics 기준 해상도, flipYZ, column-major), `scan.processing` 큐 격리와 `Sendable` 경계, `ARFrame` 보유 시간, 권한·미지원 기기·트래킹 불량 안내, 세션 중단·재개, 내보내기 파일, 접근성.
4. 재현 가능한 결함은 위치·영향·입력 조건으로 보고한다. 취향은 결함과 구분한다.
5. 소유 문서와 `last_verified`가 바뀐 사실과 맞는지, 실행한 검증과 보고가 일치하는지 확인한다. 실기기가 필요한 런타임 동작을 시뮬레이터·컴파일만으로 통과로 적지 않았는지 본다. LLM 제안을 기각·수정했으면 `LLM_REPORT.md`에 기록됐는지 확인한다.
6. 구조 검사 통과를 의미적 검토 완료로 보지 않는다(간접 참조·큐 밖 상태 접근은 grep이 못 잡는다). 이번 변경과 무관한 계정·원격 설정을 조작하지 않는다.
