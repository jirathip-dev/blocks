import Blocks
import BlocksSnapshot
@testable import BlocksUI
import Foundation
import Vision
import XCTest

@MainActor
final class FilterTests: XCTestCase {
    private let root = URL(fileURLWithPath: #filePath).deletingLastPathComponent().appendingPathComponent("../../..")

    private func decode<T: Decodable>(_ type: T.Type, fixture: String) throws -> T {
        let data = try Data(contentsOf: root.appendingPathComponent("fixtures/blocks/\(fixture)"))
        return try JSONDecoder().decode(type, from: data)
    }

    private func readText(_ block: Block, width: CGFloat, height: CGFloat = 500) async throws -> String {
        let png = try XCTUnwrap(try Snapshot(block, size: CGSize(width: width, height: height)).run([], name: "filter").pngs["filter"])
        var request = RecognizeTextRequest()
        request.usesLanguageCorrection = false
        return try await request.perform(on: png).compactMap { $0.topCandidates(1).first?.string }.joined(separator: "\n")
    }

    func testFilterOperatorsFormattingUpsertAndCycle() {
        XCTAssertEqual(FilterKind.pick.allowedOps, [.is, .isNot])
        XCTAssertEqual(FilterKind.text.allowedOps, [.is, .isNot, .contains])
        XCTAssertEqual(FilterKind.number.allowedOps, [.gt, .lt, .between, .is, .isNot])
        XCTAssertEqual(FilterKind.date.allowedOps, [.between, .gt, .lt, .is])
        XCTAssertEqual(FilterKind.bool.allowedOps, [.is])

        let sev = FilterField(
            id: "sev",
            kind: .pick,
            label: "Severity",
            options: [
                PickOption(label: "P1", value: "p1"),
                PickOption(label: "P2", value: "p2"),
                PickOption(label: "P3", value: "p3"),
            ]
        )
        XCTAssertEqual(sev.defaultOp, .is)
        let three = FilterClause(field: "sev", op: .is, values: ["p1", "p2", "p3"])
        let fmt = sev.formatClause(three)
        XCTAssertEqual(fmt.short, "P1, P2 +1")
        XCTAssertEqual(fmt.full, "P1, P2, P3")

        let money = FilterField(currency: "THB", id: "amt", kind: .number, label: "Amount")
        XCTAssertEqual(money.formatValue("15000"), "฿15,000")
        let range = FilterClause(field: "amt", op: .between, values: ["100", "500"])
        XCTAssertEqual(money.formatClause(range).short, "฿100 – ฿500")

        let dt = FilterField(era: .be, id: "created", kind: .date, label: "Created")
        XCTAssertEqual(dt.formatValue("2026-04-05", thai: true), "5 เม.ย. 2569")

        let merged = Filter.upsert([FilterClause(field: "sev", op: .is, values: ["p1"])], next: FilterClause(field: "sev", op: .is, values: ["p1", "p2"]))
        XCTAssertEqual(merged.count, 1)
        XCTAssertEqual(merged[0].values, ["p1", "p2"])

        let cycled = Filter.nextCompatibleOp(field: sev, clause: merged[0])
        XCTAssertEqual(cycled?.op, .isNot)
        XCTAssertEqual(cycled?.values, ["p1", "p2"])

        let legacy = Filter.legacyFacets([
            FilterClause(field: "sev", op: .is, values: ["p1", "p2"]),
            FilterClause(field: "region", op: .isNot, values: ["eu"]),
        ])
        XCTAssertEqual(legacy, ["sev": ["p1", "p2"]])
    }

    func testTableAutoUpgradeEvaluatorAndFacetCounts() throws {
        let budget = try decode(Blocks.Table.self, fixture: "table-budget.json")
        let budgetFields = budget.filterFields()
        XCTAssertEqual(budgetFields.map(\.id), ["dept", "status"])
        XCTAssertEqual(budgetFields[0].kind, .text)
        let eng = budget.rows.filter { budget.matchesClauses($0, fields: budgetFields, active: [FilterClause(field: "dept", op: .is, values: ["Engineering"])]) }
        XCTAssertEqual(eng.map(\.id), ["cloud", "laptops"])
        let notEng = budget.rows.filter { budget.matchesClauses($0, fields: budgetFields, active: [FilterClause(field: "dept", op: .isNot, values: ["Engineering"])]) }
        XCTAssertEqual(notEng.count, 4)

        let orders = try decode(Blocks.Table.self, fixture: "table-facet-bar.json")
        let fields = orders.filterFields()
        XCTAssertEqual(fields.map(\.id), ["dept", "status", "due", "amount"])
        XCTAssertEqual(fields.map(\.kind), [.text, .pick, .date, .number])

        let high = orders.rows.filter { orders.matchesClauses($0, fields: fields, active: [FilterClause(field: "amount", op: .gt, values: ["40000"])]) }
        XCTAssertEqual(high.map(\.id), ["INV-201", "INV-206"])

        let oct = orders.rows.filter { orders.matchesClauses($0, fields: fields, active: [FilterClause(field: "due", op: .between, values: ["2026-10-01", "2026-10-31"])]) }
        XCTAssertEqual(oct.map(\.id), ["INV-201", "INV-204", "INV-205"])

        let dept = try XCTUnwrap(fields.first { $0.id == "dept" })
        let counts = orders.facetCounts(
            field: dept,
            fields: fields,
            active: [FilterClause(field: "status", op: .is, values: ["overdue"])],
            query: ""
        )
        XCTAssertEqual(counts["Ops"], 2)
        XCTAssertEqual(counts["Sales"], 1)
        XCTAssertEqual(counts["Admin"], 1)

        let needs = try decode(Blocks.Table.self, fixture: "table-requirements.json")
        var withBoolFacet = needs
        withBoolFacet.columns = needs.columns.map { col in
            var c = col
            if c.id == "welder" { c.facet = true }
            return c
        }
        let boolFields = withBoolFacet.filterFields()
        XCTAssertEqual(boolFields.map(\.kind), [.bool])
        let welderTrue = withBoolFacet.rows.filter { withBoolFacet.matchesClauses($0, fields: boolFields, active: [FilterClause(field: "welder", op: .is, values: ["true"])]) }
        XCTAssertFalse(welderTrue.isEmpty)
        XCTAssertTrue(welderTrue.allSatisfy { $0.cells["welder"] == .bool(true) })
    }

    func testNamedFilterSeedsAndUpdatesBehaviourState() throws {
        let raw = """
        {
          "type": "screen",
          "id": "ops",
          "blocks": [
            {
              "type": "filter",
              "id": "flt",
              "name": "flt",
              "fields": [
                { "id": "sev", "label": "Severity", "kind": "pick", "options": [
                  { "value": "P1", "label": "P1" },
                  { "value": "P2", "label": "P2" }
                ]}
              ],
              "active": [
                { "field": "sev", "op": "is", "values": ["P1"] }
              ],
              "query": "db"
            },
            {
              "type": "text",
              "id": "only-filtered",
              "text": "Filtered active",
              "show": { "lt": [0, { "get": "flt" }] }
            }
          ]
        }
        """
        let screen = try JSONDecoder().decode(JSONValue.self, from: Data(raw.utf8))
        var state = Behaviour.state(screen)
        XCTAssertEqual(state["flt"], .number(1))
        XCTAssertEqual(state["flt.query"], .string("db"))
        XCTAssertEqual(state["flt.sev"], .string("P1"))
        XCTAssertEqual(state["flt.sev.op"], .string("is"))
        XCTAssertFalse(Behaviour(screen, state: state).hidden.contains("only-filtered"))

        let cleared = Filter.stateEntries(name: "flt", fields: [FilterField(id: "sev", kind: .pick, label: "Severity")], active: [], query: "")
        for (k, v) in cleared { state[k] = v }
        XCTAssertTrue(Behaviour(screen, state: state).hidden.contains("only-filtered"))
    }

    func testFilterAndTableFacetBarRenderInSwiftUIAtDesktopAndPhoneWidths() async throws {
        let flt = try decode(Blocks.Filter.self, fixture: "filter.json")
        let wide = try await readText(.filter(flt), width: 1440, height: 220)
        XCTAssertTrue(wide.contains("Severity"), wide)
        XCTAssertTrue(wide.contains("4 of 27"), wide)
        XCTAssertTrue(wide.contains("Clear all"), wide)

        let narrow = try await readText(.filter(flt), width: 390, height: 220)
        XCTAssertTrue(narrow.contains("Severity"), narrow)

        let tbl = try decode(Blocks.Table.self, fixture: "table-facet-bar.json")
        let tblWide = try await readText(.table(tbl), width: 1440, height: 600)
        XCTAssertTrue(tblWide.contains("Add filter"), tblWide)
    }
}
