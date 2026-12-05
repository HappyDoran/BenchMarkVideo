import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const script = resolve('scripts/check-swift.sh');
function run(files) {
  const root = mkdtempSync(join(tmpdir(), 'swift-'));
  try {
    for (const [path, source] of Object.entries(files)) {
      mkdirSync(join(root, path, '..'), { recursive: true });
      writeFileSync(join(root, path), source);
    }
    return spawnSync('sh', [script, 'App1'], { cwd: root, encoding: 'utf8' });
  } finally { rmSync(root, { recursive: true, force: true }); }
}
const good = {
  'App1/App/App1App.swift': 'import SwiftUI\n@main struct App1App: App { var body: some Scene { WindowGroup { HomeView() } } }\n',
  'App1/View/HomeView.swift': 'import SwiftUI\nstruct HomeView: View { @State private var model = HomeViewModel(); var body: some View { Text(model.title) } }\n',
  'App1/ViewModel/HomeViewModel.swift': 'import Observation\n@Observable final class HomeViewModel { let store = Store(); var title: String { store.name } }\n',
  'App1/Model/Store.swift': 'import Foundation\nnonisolated final class Store { let name = "a" }\nnonisolated struct Snapshot: Sendable {}\n',
  'App1Tests/StoreTests.swift': 'import XCTest\n@testable import App1\nfinal class StoreTests: XCTestCase {}\n',
};

test('규칙을 지킨 MVVM 배치는 통과한다', () => {
  const result = run(good);
  assert.equal(result.status, 0, result.stdout);
});
test('배치·계층 import·역참조·nonisolated·테스트 위반을 각각 잡는다', () => {
  const cases = {
    'App1/Helpers/Util.swift': 'struct Util {}\n',
    'App1/Model/Bad.swift': 'import SwiftUI\nnonisolated struct Bad {}\n',
    'App1/Model/Leak.swift': 'nonisolated struct Leak { let v: HomeViewModel? = nil }\n',
    'App1/Model/Plain.swift': 'final class Plain {}\n',
    'App1/ViewModel/UIModel.swift': 'import SwiftUI\nfinal class UIModel {}\n',
    'App1/ViewModel/Back.swift': 'final class Back { let v = HomeView() }\n',
    'App1/View/Direct.swift': 'import SwiftUI\nstruct Direct: View { let s = Store(); var body: some View { EmptyView() } }\n',
    'App1Tests/helper.swift': '\n',
    'App1Tests/HomeViewTests.swift': 'final class HomeViewTests { let v = HomeView() }\n',
  };
  for (const [path, source] of Object.entries(cases)) {
    const result = run({ ...good, [path]: source });
    assert.equal(result.status, 1, `${path}\n${result.stdout}`);
  }
});
test('프로젝트 고유 규칙: 처리 단계 enum·DispatchQueue·RealityKit·필수 Model 테스트·ScanViewModel 테스트 위치를 잡는다', () => {
  const stage = { ...good, 'App1/Model/MinimapRenderer.swift': 'import Foundation\nnonisolated enum MinimapRenderer {}\n', 'App1Tests/MinimapRendererTests.swift': 'import XCTest\n' };
  assert.equal(run(stage).status, 0, run(stage).stdout);
  const cases = {
    'App1/View/Stage.swift': 'import SwiftUI\nstruct Stage: View { let r = MinimapRenderer.self; var body: some View { EmptyView() } }\n',
    'App1/View/Queue.swift': 'import SwiftUI\nstruct Queue: View { var body: some View { EmptyView().onAppear { DispatchQueue.main.async {} } } }\n',
    'App1/ViewModel/RK.swift': 'import RealityKit\nfinal class RK {}\n',
    'App1Tests/MinimapRendererTests.swift': null,
    'App1Tests/OtherTests.swift': 'final class OtherTests { let v: ScanViewModel? = nil }\n',
  };
  for (const [path, source] of Object.entries(cases)) {
    const files = { ...stage, [path]: source };
    if (source === null) delete files[path];
    const result = run(files);
    assert.equal(result.status, 1, `${path}\n${result.stdout}`);
  }
});
