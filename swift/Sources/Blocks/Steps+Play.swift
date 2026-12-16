import Foundation

extension Steps {
    /// The story and step (from 1) a story is at.
    public typealias At = (story: Int, step: Int)

    /// Whether it plays a scripted demo of its `stories`.
    public var plays: Bool { style == .play }

    /// The storylines its chips pick.
    public var storylines: [Storyline] { self.stories ?? [] }

    /// Every block id a step of any story shows or hides.
    public var named: Set<String> {
        Set(storylines.flatMap { $0.steps.flatMap { ($0.show ?? []) + ($0.hide ?? []) } })
    }

    /// The story and step a local state value `"<story>/<step>"` names, else the first story's last step, as the crate's `Steps::at`.
    public func at(_ held: Lit?) -> At {
        if case .string(let h)? = held, let cut = h.lastIndex(of: "/"),
            let i = storylines.firstIndex(where: { $0.id == String(h[..<cut]) }),
            let n = Int(h[h.index(after: cut)...]), n >= 1, n <= storylines[i].steps.count
        {
            return (i, n)
        }
        return (0, storylines.first?.steps.count ?? 0)
    }

    /// The local state value of a story at a step.
    public func held(_ at: At) -> String {
        "\(storylines.indices.contains(at.story) ? storylines[at.story].id : "")/\(at.step)"
    }

    /// The ids a story hides at a step: every id a step names, but what the steps up to it show, in order, minus what they hide.
    public func hidden(_ at: At) -> Set<String> {
        var out = named
        for s in (storylines.indices.contains(at.story) ? storylines[at.story].steps : []).prefix(max(0, at.step)) {
            out.subtract(s.show ?? [])
            out.formUnion(s.hide ?? [])
        }
        return out
    }

    /// The caption lit at a step: the one with the largest `step` at or below it.
    public func lit(_ step: Int) -> Int? {
        var out: Int?
        for (k, c) in (captions ?? []).enumerated() where Int(c.step) <= step && c.step >= out.map({ captions?[$0].step ?? 0 }) ?? 0 {
            out = k
        }
        return out
    }

    /// The line read out at a story's step: "Plan our trip, step 2 of 5: the bird reacts".
    public func line(_ at: At) -> String {
        guard storylines.indices.contains(at.story) else { return "" }
        let s = storylines[at.story]
        let said = s.steps.indices.contains(at.step - 1) ? s.steps[at.step - 1].label : ""
        return "\(s.label), step \(at.step) of \(s.steps.count): \(said)"
    }

    /// How long a step holds while it plays, in seconds.
    public func hold(_ at: At) -> Double {
        let steps = storylines.indices.contains(at.story) ? storylines[at.story].steps : []
        return Double(steps.indices.contains(at.step - 1) ? steps[at.step - 1].hold ?? 2000 : 2000) / 1000
    }

    /// The step after `at` while it plays: the next step, else the next story's first, else (`loop`) the first story's first; nil once a `once` story is done.
    public func next(_ at: At) -> At? {
        if storylines.indices.contains(at.story), at.step < storylines[at.story].steps.count { return (at.story, at.step + 1) }
        if at.story + 1 < storylines.count { return (at.story + 1, 1) }
        return self.repeat == true ? (0, 1) : nil
    }
}
