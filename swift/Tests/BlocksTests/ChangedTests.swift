import Blocks
import BlocksSnapshot
import BlocksUI
import Foundation
import ImageIO
import SwiftUI
import Vision
import XCTest

@MainActor
final class ChangedTests: XCTestCase {
    private func render(_ block: Block, size: CGSize = CGSize(width: 390, height: 1100)) throws -> (Data, [String]) {
        let run = try Snapshot(block, size: size).run([], name: "changed", check: true)
        let png = try XCTUnwrap(run.pngs["changed"])
        return (png, run.faults)
    }

    private func read(_ png: Data) async throws -> String {
        var request = RecognizeTextRequest()
        request.usesLanguageCorrection = false
        let lines = try await request.perform(on: png).compactMap { $0.topCandidates(1).first?.string }
        return lines.joined(separator: "\n")
    }

    private func countColor(_ png: Data, near color: Color, tolerance: Int = 18) -> Int {
        guard let source = CGImageSourceCreateWithData(png as CFData, nil),
            let image = CGImageSourceCreateImageAtIndex(source, 0, nil),
            let space = CGColorSpace(name: CGColorSpace.sRGB)
        else { return 0 }
        let (width, height) = (image.width, image.height)
        var bytes = [UInt8](repeating: 0, count: width * height * 4)
        let drawn = bytes.withUnsafeMutableBytes { buffer in
            guard
                let context = CGContext(
                    data: buffer.baseAddress, width: width, height: height, bitsPerComponent: 8, bytesPerRow: width * 4,
                    space: space, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)
            else { return false }
            context.draw(image, in: CGRect(x: 0, y: 0, width: width, height: height))
            return true
        }
        guard drawn else { return 0 }
        let c = color.resolve(in: EnvironmentValues())
        let (tr, tg, tb) = (Int((c.red * 255).rounded()), Int((c.green * 255).rounded()), Int((c.blue * 255).rounded()))
        var hits = 0
        for i in stride(from: 0, to: bytes.count, by: 4) {
            if abs(Int(bytes[i]) - tr) <= tolerance,
                abs(Int(bytes[i + 1]) - tg) <= tolerance,
                abs(Int(bytes[i + 2]) - tb) <= tolerance
            {
                hits += 1
            }
        }
        return hits
    }

    func testFieldDefaultCodableAndChangedRulesAcrossKinds() throws {
        let json = #"""
        {
          "type": "form",
          "id": "calc",
          "fields": [
            {"type": "text", "name": "drift", "label": "Drift", "keyboard": "number", "value": "0.008", "default": {"value": "0.005", "label": "company 0.005 %"}},
            {"type": "text", "name": "price", "label": "Price", "currency": "USD", "value": 1500, "default": 1200},
            {"type": "picker", "name": "mode", "label": "Mode", "options": ["Auto", "Manual"], "value": "Manual", "default": "Auto"},
            {"type": "slider", "name": "margin", "label": "Margin", "min": 0, "max": 100, "unit": "%", "value": 30, "default": 15},
            {"type": "toggle", "name": "safety", "label": "Safety", "as": "check", "value": true, "changed": true},
            {"type": "toggle", "name": "shutoff", "label": "Auto shutoff", "value": false, "default": {"value": true, "label": "company on"}}
          ]
        }
        """#
        let form = try JSONDecoder().decode(Form.self, from: Data(json.utf8))
        let encoded = try JSONEncoder().encode(form)
        let roundTripped = try JSONDecoder().decode(Form.self, from: encoded)
        XCTAssertEqual(form, roundTripped)

        let byName = Dictionary(uniqueKeysWithValues: (form.fields ?? []).map { f -> (String, Field) in
            switch f {
            case .text(let x): (x.name, f)
            case .picker(let x): (x.name, f)
            case .slider(let x): (x.name, f)
            case .toggle(let x): (x.name, f)
            default: ("", f)
            }
        })

        let drift = try XCTUnwrap(byName["drift"])
        XCTAssertTrue(drift.isChanged())
        XCTAssertEqual(drift.defaultNote(), "company 0.005 %")
        XCTAssertFalse(drift.isChanged(.string("0.005")))
        XCTAssertNil(drift.defaultNote(.string("0.005")))

        let price = try XCTUnwrap(byName["price"])
        XCTAssertTrue(price.isChanged())
        XCTAssertEqual(price.defaultNote(), "default USD 1,200")
        XCTAssertFalse(price.isChanged(.string("1,200")))

        let mode = try XCTUnwrap(byName["mode"])
        XCTAssertTrue(mode.isChanged())
        XCTAssertEqual(mode.defaultNote(), "default Auto")
        XCTAssertEqual(mode.defaultNote(lang: "th"), "ค่าเริ่มต้น Auto")
        XCTAssertFalse(mode.isChanged(.string("Auto")))

        let margin = try XCTUnwrap(byName["margin"])
        XCTAssertTrue(margin.isChanged())
        XCTAssertEqual(margin.defaultNote(), "default 15\u{a0}%")
        XCTAssertFalse(margin.isChanged(.number(15)))

        let safety = try XCTUnwrap(byName["safety"])
        XCTAssertTrue(safety.isChanged())
        XCTAssertNil(safety.defaultNote())

        let shutoff = try XCTUnwrap(byName["shutoff"])
        XCTAssertTrue(shutoff.isChanged())
        XCTAssertEqual(shutoff.defaultNote(), "company on")
        XCTAssertFalse(shutoff.isChanged(.bool(true)))
    }

    func testSwiftUIRendersChangedRowDotAndWarnFormFields() async throws {
        let palette = Look(still: true).palette
        let changedRow = Screen(blocks: [.row(Row(changed: true, id: "r", subtitle: .string("Overridden"), title: "Safety briefing"))], id: "sr")
        let plainRow = Screen(blocks: [.row(Row(id: "r", subtitle: .string("Overridden"), title: "Safety briefing"))], id: "sp")
        let (changedRowPng, rowFaults) = try render(.screen(changedRow), size: CGSize(width: 390, height: 200))
        let (plainRowPng, _) = try render(.screen(plainRow), size: CGSize(width: 390, height: 200))
        XCTAssertEqual(rowFaults, [])
        XCTAssertGreaterThan(countColor(changedRowPng, near: palette.lead), countColor(plainRowPng, near: palette.lead))

        let formScreen = Screen(
            blocks: [
                .form(
                    Form(
                        fields: [
                            .text(TextField(
                                default: .namedDefault(NamedDefault(label: "company 0.005 %", value: .string("0.005"))),
                                keyboard: .number,
                                label: "Drift",
                                name: "drift",
                                value: .string("0.008")
                            )),
                            .picker(PickerField(
                                default: .fieldValue(.string("Auto")),
                                label: "Mode",
                                name: "mode",
                                options: ["Auto", "Manual"],
                                value: .string("Manual")
                            )),
                            .slider(SliderField(
                                default: .fieldValue(.number(15)),
                                label: "Margin",
                                max: 100,
                                min: 0,
                                name: "margin",
                                unit: "%",
                                value: 30
                            )),
                            .toggle(ToggleField(
                                as: .check,
                                changed: true,
                                label: "Safety check",
                                name: "safety",
                                value: .bool(true)
                            )),
                            .toggle(ToggleField(
                                default: .namedDefault(NamedDefault(label: "company on", value: .bool(true))),
                                label: "Auto shutoff",
                                name: "shutoff",
                                value: .bool(false)
                            )),
                            .date(DateField(
                                default: .fieldValue(.string("2026-01-01")),
                                label: "Start",
                                name: "start",
                                value: "2026-01-05"
                            )),
                            .search(SearchField(
                                default: .fieldValue(.string("all")),
                                label: "Filter",
                                name: "filter",
                                value: "active"
                            )),
                            .colour(ColourField(
                                default: .fieldValue(.string("blue")),
                                label: "Tag",
                                name: "tag",
                                palette: [.red, .blue, .green],
                                value: .red
                            )),
                        ],
                        id: "calc"
                    )
                ),
            ],
            id: "s"
        )
        let plainForm = Screen(
            blocks: [
                .form(Form(fields: [.text(TextField(default: .fieldValue(.string("0.005")), label: "Drift", name: "drift", value: .string("0.005")))], id: "p")),
            ],
            id: "pf"
        )
        let (formPng, formFaults) = try render(.screen(formScreen), size: CGSize(width: 390, height: 1200))
        let (plainFormPng, _) = try render(.screen(plainForm), size: CGSize(width: 390, height: 300))
        XCTAssertEqual(formFaults, [])
        XCTAssertGreaterThan(countColor(formPng, near: palette.amber), 0)
        XCTAssertEqual(countColor(plainFormPng, near: palette.amber), 0)

        let text = try await read(formPng)
        XCTAssertTrue(text.contains("company 0.005 %"), text)
        XCTAssertTrue(text.contains("default Auto"), text)
        XCTAssertTrue(text.contains("default 15"), text)
        XCTAssertTrue(text.contains("company on"), text)
        XCTAssertTrue(text.contains("default 2026-01-01"), text)
        XCTAssertTrue(text.contains("default all"), text)
        XCTAssertTrue(text.contains("default blue"), text)
    }
}
