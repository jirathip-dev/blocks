import Blocks
import BlocksUI
import Foundation
import SwiftUI

@main
struct MonkeyHostApp: App {
    private let screen: Result<Block, any Error> = Result {
        let path = ProcessInfo.processInfo.environment["BLOCKS_SCREEN"] ?? ""
        return try JSONDecoder().decode(Block.self, from: Data(contentsOf: URL(fileURLWithPath: path)))
    }

    init() {
        if let id = Bundle.main.bundleIdentifier { UserDefaults.standard.removePersistentDomain(forName: id) }
    }

    var body: some SwiftUI.Scene {
        WindowGroup {
            switch screen {
            case .success(let block): BlocksView(block, source: .core, act: Self.act)
            case .failure(let error): Text("BLOCKS_SCREEN: \(error.localizedDescription)")
            }
        }
    }

    @MainActor
    private static func act(_ action: BlockAction) {
        switch action.action {
        case "crash": fatalError("monkey host: crash")
        case "hang": Thread.sleep(forTimeInterval: 20)
        default: break
        }
    }
}
