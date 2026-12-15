import Blocks
import XCTest

final class UploadWordsTests: XCTestCase {
    func testAnUploadNamesWhatItTakesInWordsNotMimeTypes() {
        let field = { (accept: [String]) in UploadField(accept: accept.map { Accept(rawValue: $0) }, name: "doc").hint(on: true) }
        XCTAssertEqual(field(["application/pdf", "image/*"]), "PDF or images")
        XCTAssertEqual(field(["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", ".csv"]), "sheets")
        XCTAssertEqual(field(["application/vnd.openxmlformats-officedocument.wordprocessingml.document", ".key"]), ".docx or .key")
    }
}
