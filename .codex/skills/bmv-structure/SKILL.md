---
name: bmv-structure
description: 파일·폴더·타깃을 추가하거나 옮기고 의존 경계를 바꿀 때 적용한다.
---

# bmv-structure

1. `TECH_RULES.md` 아키텍처 절과 `docs/architecture/folder-structure.md`를 읽고 기존 계층(`App`·`Model`·`ViewModel`·`View`)과 타깃(`BenchMarkVideo`·`BenchMarkVideoTests`)에 배치할 수 있는지 먼저 판단한다. Swift 파일 배치·import 규칙은 `bmv-mvvm`이 소유한다.
2. 새 Swift 패키지·타깃·서드파티 의존을 만들지 않는다. 표준 프레임워크로 불가능할 때만 사용자 결정 뒤 추가하고 `TECH_RULES.md`·`DESIGN.md`에 사유를 적는다.
3. 폴더가 synchronized group이라 디스크에서 옮기면 타깃에 반영된다. 파일 추가·이동 때문에 `project.pbxproj`를 손으로 고치지 않는다.
4. 파일을 추가·이동·삭제하면 `docs/architecture/folder-structure.md`를 같은 변경에서 갱신하고, 역할 쓰기 범위가 바뀌면 `docs/AI_AGENT_HARNESS.md` 역할 표도 고친다. 검사 대상이 바뀌면 `scripts/check-swift.sh`·`structure.config.mjs`를 함께 고친다.
5. `pnpm check`와 컴파일을 실행한다. 검사가 잡지 못하는 의미 위반(간접 참조, 책임 혼합)은 리뷰에서 본다.
