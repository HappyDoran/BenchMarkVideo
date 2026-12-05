#!/bin/sh
# Swift MVVM 배치·계층 의존 검사. 규칙 본문은 TECH_RULES.md와 mvvm skill이 소유한다.
# grep 기반이라 간접 참조·의미 위반은 잡지 못하며 리뷰 대상이다.
set -u
APP="${1:-BenchMarkVideo}"
TESTS="${APP}Tests"
fail=0
report() { # 메시지 위반목록
  [ -n "$2" ] || return 0
  printf '%s\n' "$2" | sed "s|^|✗ $1: |"
  fail=1
}
# 폴더에 최상위로 선언된 타입 이름을 a|b|c 형태로 모은다. $2는 선언 종류.
types() {
  cat "$APP/$1"/*.swift 2>/dev/null | sed -nE "s/^([@A-Za-z()]+ )*($2) ([A-Z][A-Za-z0-9_]*).*/\\3/p" | sort -u | paste -sd'|' -
}
uses() { # 폴더 이름목록 → 그 이름을 쓰는 파일
  [ -n "$2" ] || return 0
  grep -lwE "$2" "$APP/$1"/*.swift 2>/dev/null
}

[ -d "$APP" ] || { echo "✗ 소스 폴더 없음: $APP"; exit 1; }

report "App·Model·ViewModel·View 밖 또는 하위 폴더" "$(find "$APP" -name '*.swift' | grep -vE "^$APP/(App|Model|ViewModel|View)/[^/]+\.swift$")"

VIEW_TYPES=$(types View 'class|struct|enum|actor|protocol')
VIEWMODEL_TYPES=$(types ViewModel 'class|struct|enum|actor|protocol')
# 프로젝트 고유: View가 직접 부르면 안 되는 처리 단계 enum(순수 함수 묶음)을 Model 객체에 더한다.
STAGE_ENUMS='DepthFrameProcessor|MinimapRenderer|GridExporter'
MODEL_OBJECTS=$(printf '%s|%s' "$(types Model 'class|actor')" "$STAGE_ENUMS" | sed 's/^|//')

report "Model에서 UI 프레임워크 import" "$(grep -lE '^import (SwiftUI|UIKit|AppKit|Observation)$' "$APP"/Model/*.swift 2>/dev/null)"
report "Model이 ViewModel·View 참조" "$(uses Model "$(printf '%s|%s' "$VIEW_TYPES" "$VIEWMODEL_TYPES" | sed -e 's/^|//' -e 's/|$//')")"
report "ViewModel에서 UI 프레임워크 import" "$(grep -lE '^import (SwiftUI|UIKit|AppKit|RealityKit)$' "$APP"/ViewModel/*.swift 2>/dev/null)"
report "ViewModel이 View 참조" "$(uses ViewModel "$VIEW_TYPES")"
report "View가 Model 객체(class·actor·처리 단계 enum) 직접 참조" "$(uses View "$MODEL_OBJECTS")"
report "Model 최상위 타입에 nonisolated 누락" "$(grep -HnE '^(((public|internal|private|fileprivate|package)(\([a-z]+\))?|final) )*(class|struct|enum|actor) ' "$APP"/Model/*.swift 2>/dev/null)"

report "View에서 큐 접근(DispatchQueue)" "$(grep -lw 'DispatchQueue' "$APP"/View/*.swift 2>/dev/null)"

# 프로젝트 고유: 녹화 진단 조건은 project Debug 구성 한 곳에만 정의하고 Release에는 두지 않는다.
PBX="$APP.xcodeproj/project.pbxproj"
if [ -f "$PBX" ]; then
  [ "$(grep -c 'SWIFT_ACTIVE_COMPILATION_CONDITIONS = "DEBUG SCAN_DIAGNOSTICS $(inherited)";' "$PBX")" -eq 1 ] \
    || report "SCAN_DIAGNOSTICS 정의" "project Debug 구성 한 곳에만 정의해야 함"
  report "SCAN_DIAGNOSTICS 정의" "$(sed -n '/\/\* Release \*\//,/name = Release;/p' "$PBX" | grep -q SCAN_DIAGNOSTICS && echo 'Release 구성에 정의 금지')"
fi

if [ -d "$TESTS" ]; then
  # 프로젝트 고유: 깨지면 조용히 틀린 지도가 나가는 Model 타입은 테스트 파일이 있어야 한다.
  for m in DepthFrameProcessor OccupancyGrid MinimapRenderer ScanPipeline; do
    [ -f "$APP/Model/$m.swift" ] && [ ! -f "$TESTS/${m}Tests.swift" ] && report "Model 순수 로직 테스트 없음" "$TESTS/${m}Tests.swift"
  done
  # 프로젝트 고유: ScanViewModel은 자기 테스트 파일에서만 검증한다.
  report "ScanViewModel 참조는 ScanViewModelTests.swift에서만" "$(grep -lw 'ScanViewModel' "$TESTS"/*.swift 2>/dev/null | grep -v '/ScanViewModelTests\.swift$')"
  report "테스트 파일 이름·위치(<Type>Tests.swift)" "$(find "$TESTS" -name '*.swift' | grep -vE "^$TESTS/[A-Za-z0-9_]+Tests\.swift$")"
  [ -n "$VIEW_TYPES" ] && report "테스트가 View 참조" "$(grep -lwE "$VIEW_TYPES" "$TESTS"/*.swift 2>/dev/null)"
fi

[ "$fail" -eq 0 ] || { echo "Swift 구조 검사 실패"; exit 1; }
echo "Swift MVVM 배치·계층 검사 통과"
