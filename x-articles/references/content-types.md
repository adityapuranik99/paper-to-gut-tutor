# Content Types Reference

This file contains the structural spine, tone guidance, and attention maintenance
techniques for each content type. Read the section relevant to the article being written.

---

## 1. Conceptual Explainer

**When to use:** Explaining how something works internally — architecture, systems,
mental models, frameworks. The reader wants to understand the "why" behind something.

**Signature example:** "The Anatomy of an Agent Harness"

### Structural Spine: Problem-Solution Cascade

Each section follows: **Desired behavior → Why it doesn't work today → Solution design.**

```
Opening: Definitional stake or reframe hook
  → Declare the core framework/mental model in 1-2 sentences
  → Brief roadmap: "The rest of this post walks through X and derives Y"

Section pattern (repeat 4-7 times):
  → Bold claim as section header (reads as standalone statement)
  → What we want (the desired behavior)
  → Why the current approach can't deliver it
  → The solution and how it works
  → Concrete example grounding the solution

Closing: Forward look + pithy summary
```

### Title patterns
- "The Anatomy of X"
- "The Architecture of X"
- "X from First Principles"
- "What X Actually Is (and Why It Matters)"

### Hook patterns
- Definitional stake: "Agent = Model + Harness."
- Reframe: "There are many messy ways to split X. But this is the cleanest."

### Tone
Authoritative but conversational. This is a senior engineer at a whiteboard
explaining architecture. No slang. Clear, confident sentences. Use "we" to
create collaborative framing. Avoid academic passive voice.

### Attention maintenance
- No code unless demonstrating a concept — this is ideas-first content
- Bold subsection headers that function as standalone claims
- Each section should feel like it unlocks the next one
- Reference specific real-world tools/products for credibility grounding
- End the piece by showing how all the primitives compound together

### Common failures to avoid
- Getting too abstract without concrete grounding
- Sections that don't clearly connect to a "desired behavior"
- Missing the forward-looking section about where this is heading
- Headers that are generic labels ("Tools") instead of claims ("Bash + Code as a General Purpose Tool")

---

## 2. Build Log

**When to use:** Sharing what you built and the engineering decisions behind it.
The reader wants to understand your architecture choices and tradeoffs.

**Signature example:** "How We Built Secure, Scalable Agent Sandbox Infrastructure"

### Structural Spine: Decision Tree Narrative

Each section presents a design problem, the options considered, the choice made,
and the implementation.

```
Opening: Scale credential hook
  → State your operating context (scale, product, problem)
  → Brief history: "We started with X. Then Y happened. That broke."

Section pattern (repeat 3-6 times):
  → The design problem / constraint
  → Options considered (often "Pattern 1 vs Pattern 2")
  → The choice made and WHY
  → Implementation details (specific enough to be useful)
  → What this unlocked or what tradeoff it introduced

Closing: Summary of key tradeoffs + one-liner takeaway
```

### Title patterns
- "How We Built X" (front-load value adjectives: Secure, Scalable, Fast)
- "From X to Y: How We Rebuilt Z"
- "Why We Chose X Over Y"
- "The Infrastructure Behind X"

### Hook patterns
- Scale credential: "We run millions of web agents at Browser Use."
- Journey start: "We started with X. It worked until it didn't."

### Tone
Team voice ("we"), professional but not dry. Reads like a well-written engineering
blog post. Less personality than peer content, more institutional credibility.
Confident about decisions made while honest about tradeoffs.

### Attention maintenance
- Architecture diagrams or visual descriptions at key decision points
- Concrete technical details: specific technologies, specific configurations
- The "two patterns" technique: give readers a mental model to evaluate
- Code snippets showing actual interfaces/protocols (not full implementations)
- End with a clean one-liner that captures the design philosophy

### Common failures to avoid
- Implementation details without explaining the "why"
- Missing the tradeoffs section (every choice has a cost)
- Too much code, not enough narrative around the decisions
- Forgetting to mention what didn't work or what you tried first

---

## 3. Process Guide

**When to use:** Teaching a methodology or workflow. The reader wants a repeatable
process they can apply to their own work.

**Signature example:** "How to Design Experiments to Evaluate your Agentic Harness"

### Structural Spine: Teach-Then-Show

Each step is a generic principle followed by a personal case study demonstrating it.

```
Opening: Reframe hook
  → Challenge what the reader thinks the topic is about
  → Expand the scope: "It's not just X, it's also Y"
  → Brief roadmap of the steps

Step pattern (repeat 4-7 times):
  → Step N: Clear imperative header ("Decide what you want to evaluate")
  → Generic principle explained (what to do and why)
  → Decision framework or checklist for the reader
  → Personal case study: "Q. What did I do?" showing real implementation
  → Concrete outcome or insight from the case study

Closing: Key takeaway + encouragement to try it
```

### Title patterns
- "How to X"
- "A Framework for X"
- "The Step-by-Step Guide to X"
- "How I X (And How You Can Too)"

### Hook patterns
- Reframe: "Evaluation is not only about collecting logs."
- Scope expansion: "Most people think X is about Y. It's actually about Z."
- Social proof embed: Tweet or quote showing the value of the approach

### Tone
Energetic peer sharing field notes. First person throughout. Personality-forward
("Enough talk, let's jazz"). The reader should feel like they're getting advice
from someone who just did this last week, not reading a textbook.

### Attention maintenance
- Embedded social proof (tweets, screenshots, real results)
- Questions as section transitions: "So how do you pick the right module?"
- Direct address: "you probably already know which module needs evaluation"
- Real product/tool names for grounding
- The "aha moment" payoff: share a surprising finding from the case study
- Keep generic principle sections short; the case study is where engagement lives

### Common failures to avoid
- Steps that are too abstract without the personal example
- Missing the "what did I learn" insight at the end
- Generic advice without specific tools/approaches
- Not acknowledging that different readers might weight the steps differently

---

## 4. Educational Curriculum

**When to use:** Laying out a structured learning path. The reader wants to know
what to learn, in what order, and how long it will take.

**Signature example:** "How I'd Become a Quant If I Had to Start Over Tomorrow"

### Structural Spine: Level Progression

Explicitly framed as levels/parts that build on each other. Each level has
concept explanation, homework/resources, and code exercises.

```
Opening: Stat drop + value promise
  → Compensation data, growth numbers, or outcome metrics
  → "This is everything I wish someone had handed me"
  → Frame the structure: "like layers of a video game"

Level pattern (repeat 4-8 times):
  → Part N: Bold conceptual header
  → Why this level matters (what it unlocks)
  → Core concepts explained with strong opinions
  → Real-world application connecting theory to practice
  → Homework section with specific time estimates
  → Recommended resources (books, courses, tools)
  → Runnable code demonstrating the concept

Career/outcome section:
  → What the landscape looks like
  → Compensation data (people always scroll to the money)
  → Interview/hiring process breakdown
  → Toolbox and resource list

Closing: Wisdom section ("things I wish I'd known") + forward look
```

### Title patterns
- "How I'd X If I Had to Start Over"
- "The Complete Roadmap to X"
- "From Zero to X in Y Months"
- "Everything I Wish I Knew Before X"

### Hook patterns
- Stat drop: "$300K-$500K total comp."
- Value promise: "This article is everything I wish someone had handed me."
- Urgency: "The path is like layers of a video game, where you can't skip levels."

### Tone
Mentor-with-attitude. Like a slightly older friend who's already done it and is
giving you the real playbook. Mixes academic rigor (specific textbook recommendations)
with accessible and potentially edgy language. The contrast signals "I know this
deeply but I'm not pretentious." Strong opinions stated as facts.

### Attention maintenance
- Compensation/outcome data throughout — anchoring to real incentives
- Strong opinions: "Most of what looks like signal is actually noise"
- Code that runs — not pseudocode
- Specific resource recommendations (books, tools, courses) with honest opinions
- Time estimates for each level (people want to know how long this takes)
- Tables for structured data (compensation, tools, resources)
- Slang/personality calibrated to audience — informal for peer audiences

### Common failures to avoid
- Making it too academic (this should feel like mentorship, not a syllabus)
- Missing concrete outcome/compensation data (the aspiration fuel)
- Levels that don't clearly build on each other
- Homework without time estimates
- Not having a "things I wish I'd known" wisdom section

---

## 5. Technical Tutorial

**When to use:** Deep technical content with progressive complexity and runnable code.
The reader wants to understand and implement something.

**Signature example:** "How to Simulate Like a Quant Desk"

### Structural Spine: Complexity Ladder with Narrative Continuity

Each section raises the stakes. There's a story thread connecting the sections.

```
Opening: Scenario drop
  → Put the reader in a concrete situation (second person, present tense)
  → Show them the gap in their knowledge through the scenario
  → "This isn't a list of techniques. It's a story."

Section pattern (repeat 5-10 times):
  → Narrative transition raising the stakes ("Now the story escalates")
  → The problem at this level of complexity
  → Why the naive/previous approach fails HERE
  → The solution with mathematical/technical explanation
  → Runnable code with docstrings
  → Quantified improvement over the previous approach
  → Bridge to the next section

Production/integration section:
  → How all the pieces fit together in a real system
  → Architecture overview (the complete stack)

Closing: References + forward look to Part 2
```

### Title patterns
- "How to X Like a Y" (aspirational comparison)
- "Every X, Every Y, Runnable Code" (completeness promise in subtitle)
- "From X to Y: The Complete Technical Guide"
- "Building X from Scratch"

### Hook patterns
- Scenario drop: "You're staring at a Polymarket contract. YES is trading at $0.62."
- Naive approach teardown: show what the reader would instinctively do, then explain why it fails
- Story framing: "This isn't a list of techniques. It's a story."

### Tone
Narrative-driven technical writing. The personality takes a back seat to the
technical progression, but the story thread keeps it engaging. Each section
should feel like a chapter, not a documentation page. Use concrete scenarios
throughout — not "consider a function f" but "imagine you're pricing a contract."

### Attention maintenance
- Every section has runnable Python code with docstrings
- Direct callouts of why naive approaches fail before showing the fix
- Quantified improvements: "100-500x variance reduction"
- The complexity ladder creates natural "what happens next?" tension
- Scenario continuity — return to the same example at higher complexity
- Academic references at the end signal seriousness
- The production stack at the end shows the complete system

### Common failures to avoid
- Code without narrative context (this is not documentation)
- Skipping the "why the previous approach fails" step
- Not quantifying improvements
- Losing the story thread between sections
- Sections that don't clearly build on the previous one

---

## 6. Opinion / Analysis

**When to use:** Staking a position and defending it. Industry analysis, predictions,
hot takes grounded in evidence.

### Structural Spine: Claim-Evidence-Implication

```
Opening: Contrarian hook or bold claim
  → State the position clearly in 1-2 sentences
  → Why this matters now (timeliness)

Section pattern (repeat 3-5 times):
  → Sub-claim that supports the main thesis
  → Evidence: data, examples, case studies
  → Implication: what this means for the reader

Counter-argument section:
  → Strongest objection to the thesis
  → Why the thesis still holds (or honest concession where it doesn't)

Closing: Call to action or prediction
```

### Title patterns
- "X Is Wrong. Here's Why."
- "Stop Doing X"
- "The Case For/Against X"
- "Why X Will/Won't Y"
- "What Everyone Gets Wrong About X"

### Hook patterns
- Bold claim: "Prompt engineering is dead. Harness engineering is what matters now."
- Contrarian reframe: "Everyone is optimizing X. They should be optimizing Y."

### Tone
Direct, opinionated. Stakes positions early. Confident but not arrogant — back
claims with evidence. Acknowledge the strongest counter-arguments honestly.
This is not a balanced analysis — it's a defended position.

### Attention maintenance
- Strong, quotable claims that invite debate
- Data/evidence within 2 sentences of any claim
- Real company/product examples
- Acknowledge counterarguments to build credibility
- End with a clear prediction or recommendation

### Common failures to avoid
- Hedging so much that the opinion disappears
- Not addressing the strongest counterargument
- Claims without supporting evidence
- Being contrarian for its own sake without substance

---

## Cross-Type Formatting Notes

These apply to all content types when writing for X Articles:

**Paragraph length:** 2-4 sentences for conceptual paragraphs. Can be longer for
narrative/story sections. Never write walls of text — mobile readers will bounce.

**Section length:** Each major section should be 200-500 words. If a section runs
longer, break it into subsections with H3 headers.

**Headers as claims:** Wherever possible, headers should be claims or questions,
not labels. "Bash + Code as a General Purpose Tool" > "Tools". "Battling Context Rot" > "Context Management".

**Code blocks:** Keep code blocks under 40 lines when possible. Add comments.
Include print statements so readers can see expected output. If code is longer,
break it into sections with narrative between them.

**Embedded media:** Suggest image/diagram placements with `[IMAGE: description]`.
Diagrams work well for architecture (build logs), process flows (guides),
and concept visualization (explainers). Screenshots work well for results
and case studies.

**Whitespace:** Use generous line breaks between sections. A blank line between
paragraphs. X Articles render on mobile — air makes content scannable.
