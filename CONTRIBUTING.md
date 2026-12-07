# Contributing New Maps

You can add a learning map for **any subject** in a few minutes:

1. Create a folder at `maps/<map-slug>/` (lowercase letters and hyphens, e.g. `python-for-data`).
2. Create `maps/<map-slug>/map.json` following `core/schema.json` (or ask your AI coding assistant using `skills/map-anything/SKILL.md`).
3. Make sure that:
   - `id` matches the folder name;
   - at least 1 root step has `"requires": []`;
   - there are no dependency cycles;
   - every step includes `intuition`, `analogy`, `practice`, `deep`, and `checkpoint`.
4. Validate locally before opening a PR:

```bash
node core/verify.mjs
```
