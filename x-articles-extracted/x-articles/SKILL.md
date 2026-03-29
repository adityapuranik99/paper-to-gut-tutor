---
name: x-articles
description: Write high-engagement long-form X (Twitter) Articles — the native blogging format on X that supports rich text, headers, images, embedded posts, and up to 100K characters. Use this skill whenever the user wants to write an article, long-form post, technical blog, tutorial, career guide, build log, or any substantial written content intended for X Articles or similar platforms. Triggers include mentions of "article," "X article," "Twitter article," "long-form post," "write about," "blog post for X," "technical writeup," or any request to draft content that would be published as a rich-text article. Also use when the user says "let's write about," "draft an article on," "I want to publish," or references creating content using the article framework. Do NOT use for short tweets, threads (multi-tweet sequences), or quick social posts.
---

# X Articles Writing Skill

## What This Skill Does

This skill helps you write high-engagement long-form articles for X (Twitter) Articles — the native rich-text publishing format that supports headers, subheaders, bold/italic, images, embedded posts, code blocks, and up to 100K characters.

The skill is built from structural analysis of five high-performing technical articles and encodes their patterns into a repeatable framework. It covers: title generation, opening hooks, content theming, structural patterns, attention maintenance, voice calibration, and X Articles formatting.

## Before Writing: Read the Framework Reference

Before drafting any article, read the framework reference file:

```
Read: references/FRAMEWORK.md
```

This contains the complete writing framework including title archetypes, opening hook patterns, content themes, attention techniques, and formatting rules. The SKILL.md you're reading now is the workflow — FRAMEWORK.md is the playbook.

---

## Workflow

### Step 1: Understand the Article's Purpose

Before writing anything, clarify these with the user:

1. **Topic**: What is the article about?
2. **Audience**: Who is reading this? (engineers, founders, students, general tech audience)
3. **Goal**: What should the reader walk away with? (understanding a concept, a framework to apply, motivation to try something, a step-by-step they can follow)
4. **Content type**: This determines which structural theme and title archetype to use. See FRAMEWORK.md for the five content types and their mappings.

If the user hasn't specified these, infer from context and confirm.

### Step 2: Generate Title Options

Using the Title Archetypes from FRAMEWORK.md, generate 3-5 title candidates. Each should use a different archetype. Present them to the user with a brief note on why each works.

**Title quality checklist:**
- Does it create curiosity or promise value?
- Is it specific enough that someone knows what they'll learn?
- Does it work as a standalone hook when shared as a post on X?
- Would YOU click on it in a feed full of noise?

### Step 3: Craft the Opening Hook

The first 2-3 sentences determine whether someone reads or scrolls. Use one of the Opening Hook Patterns from FRAMEWORK.md. The hook should match the content type.

**Opening quality checklist:**
- Does it create an information gap or emotional pull within 2 sentences?
- Does it avoid generic throat-clearing ("In today's world...", "As we all know...")?
- Does it ground the reader in something concrete — a number, a scenario, a bold claim?

### Step 4: Select the Structural Theme

Based on the content type, select one of the five structural themes from FRAMEWORK.md. The theme determines how the article flows section to section.

The themes are:
1. Problem-Solution Cascade
2. Teach-Then-Show
3. Complexity Ladder
4. Decision Tree Narrative
5. Curriculum Progression

Each theme has rules for section transitions, pacing, and what each section must contain. See FRAMEWORK.md for full details.

### Step 5: Draft the Article

Write the full article following these rules:

**Formatting for X Articles:**
- Use H2 (`##`) for major sections, H3 (`###`) for subsections
- Use **bold** for key terms on first introduction
- Use short paragraphs (2-4 sentences max per paragraph)
- Use line breaks liberally — X Articles are read on mobile
- Embed code blocks with language tags when showing code
- Place `[IMAGE: description]` markers where the user should add images, diagrams, or screenshots
- Place `[EMBED: description]` markers where the user should embed an X post
- End with a clear closing — either a one-liner takeaway, a call to action, or a "what's next" tease

**Writing rules (non-negotiable):**
- Every abstract claim gets grounded with a concrete example, number, or scenario within 2 sentences
- No section longer than ~400 words without a subheading, code block, image marker, or structural break
- Use second person ("you") for instructional content, first person ("I/we") for narratives and build logs
- Strong opinions are encouraged — hedge less, commit more
- Avoid corporate/academic tone. Write like you're explaining to a smart friend
- Personality is welcome but calibrate to the content type (see Voice Guidelines in FRAMEWORK.md)

**Attention maintenance (apply throughout):**
- Quantify payoffs when possible ("100x variance reduction", "cut cost by 40%")
- Use questions as section transitions
- Insert "aha moments" — surprising findings, counterintuitive results, unexpected connections
- End sections with forward momentum ("But this breaks when..." / "That gets us to the next problem")

### Step 6: Write the Promotional Post

After the article is complete, draft a short X post (under 280 characters ideally, max 4000) to promote the article. This should:
- Tease the core insight without giving it away
- Use a hook from the article's opening or most surprising finding
- End with "Full article:" or similar pointer

### Step 7: Review and Refine

Before presenting the final draft, self-check:
- [ ] Title creates curiosity or promises clear value
- [ ] Opening hook lands in the first 2 sentences
- [ ] Every section earns its place — no filler
- [ ] Concrete examples ground every abstract claim
- [ ] Code blocks (if any) are runnable, not pseudocode
- [ ] Formatting works for mobile reading (short paragraphs, clear headers)
- [ ] Closing has energy — not a fade-out
- [ ] Promotional post is ready

---

## Output Format

Deliver the article as a markdown file (`.md`) that maps directly to X Articles formatting:
- `#` = Article title (H1)
- `##` = Section headers (H2)
- `###` = Subsection headers (H3)
- Standard markdown for bold, italic, code blocks, lists
- `[IMAGE: description]` for image placement
- `[EMBED: description]` for embedded X post placement
- Include the promotional post at the end, separated by `---`

Save the article to `/mnt/user-data/outputs/` and present it to the user.
