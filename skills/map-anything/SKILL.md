---
name: map-anything
description: Create and validate new interactive learning maps following the Map-Anything schema.
---

# How to Create a New Map in Map-Anything

When the user asks for a map to learn any topic:

1. **Align scope (3 quick questions):**
   - What is the user's current level (beginner, intermediate, practical)?
   - What is their real goal (work, exams, building a project)?
   - Preferred language (`en` default, or `pt-BR`).

2. **Design the skill tree (acyclic DAG):**
   - Create **5 to 7 steps** connected via `requires` (at least 1 root with `requires: []`).
   - Set `position: { col, row }` so dependencies flow left (`col: 0`) to right without overlapping.

3. **Author each node with 3 layers + practice:**
   - `levels.intuition`: clear explanation in 2–4 lines, zero jargon.
   - `levels.analogy`: short everyday analogy.
   - `levels.practice`: common mistake or real-world usage + interactive `widget` (`comma-toggle`, `word-swap`, `text-trimmer`, `tradeoff-slider`, or `logic-sim`).
   - `levels.deep`: nuances, edge cases, or advanced trade-offs.
   - `checkpoint`: 1 practical decision scenario with `options`, `answer` (index), and `explanation`.

4. **Save & validate:**
   - Save at `maps/<slug>/map.json` (`id` must match `<slug>`).
   - Run `node core/verify.mjs` and fix any errors before opening in the browser.
