<div align="center">

<h1>Map-Anything</h1>

<p><strong>Learn anything through interactive skill maps — on the Web and Native Rust Desktop.</strong></p>

[![Live Web](https://img.shields.io/badge/Web-Launch%20Live-2563EB?style=flat&logo=googlechrome&logoColor=white)](https://craftlab-ai.github.io/map-anything/)
[![Download Desktop](https://img.shields.io/badge/Desktop-Download%20Windows%20(.zip)-EA580C?style=flat&logo=rust&logoColor=white)](https://github.com/craftlab-ai/map-anything/releases/latest/download/map-anything-desktop-windows-x64.zip)
[![Verify Maps](https://img.shields.io/github/actions/workflow/status/craftlab-ai/map-anything/verify.yml?style=flat&logo=githubactions&logoColor=white&label=Verify%20Maps)](https://github.com/craftlab-ai/map-anything/actions/workflows/verify.yml)
[![Deploy Pages](https://img.shields.io/github/actions/workflow/status/craftlab-ai/map-anything/pages.yml?style=flat&logo=githubpages&logoColor=white&label=Web%20Deploy)](https://github.com/craftlab-ai/map-anything/actions/workflows/pages.yml)
[![Rust Desktop](https://img.shields.io/badge/Desktop-Rust%20%28tao%20%2B%20wry%29-EA580C?style=flat&logo=rust&logoColor=white)](#-rust-desktop-app-offline)
[![License: MIT](https://img.shields.io/badge/License-MIT-059669?style=flat)](LICENSE)

</div>

---

<div align="center">
  <img src="assets/demo-desktop.gif" alt="Map-Anything Desktop (Rust)" width="90%" />
</div>

<br/>

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="assets/preview-logic.png" alt="Programming Logic Map" width="100%" /><br/>
      <strong>Programming Logic from Scratch</strong> — live code simulator &amp; prerequisite skill tree.
    </td>
    <td width="50%" valign="top">
      <img src="assets/preview-portuguese.png" alt="Clear Writing Map" width="100%" /><br/>
      <strong>Interactive Writing Lab</strong> — hands-on comma lab, logic checks &amp; text trimmer.
    </td>
  </tr>
</table>

---

Instead of static lists or walls of text, **Map-Anything** turns any subject into an **interactive skill tree** with real prerequisites, everyday analogies, hands-on widgets inside every step, and quick challenges that unlock what comes next.

## Why Map-Anything?
* **See the big picture:** track the whole subject at a glance (`Locked` → `Unlocked` → `Mastered`).
* **3 layers per step:** **1. Intuition (+ Analogy)**, **2. Practice (interactive widgets)**, and **3. Deep Dive**.
* **Learn any topic on demand:** click **`+ Create map`** in the top bar to generate new maps via AI (OpenAI/Gemini API key or free Copy-Prompt → Paste-JSON workflow).
* **Web + Rust Desktop:** shared UI running live in the browser (GitHub Pages) and natively offline in Rust (`tao` + `wry`).

---

## Included Maps
| Map | Category | Steps |
| :--- | :--- | :---: |
| [`programming-logic`](maps/programming-logic/map.json) | Technology & Programming | 6 |
| [`sql-basics-to-joins`](maps/sql-basics-to-joins/map.json) | Data & Engineering | 5 |
| [`git-and-github`](maps/git-and-github/map.json) | Technology & Programming | 5 |
| [`banking-fraud-detection`](maps/banking-fraud-detection/map.json) | Data, AI & Banking | 5 |
| [`personal-finance`](maps/personal-finance/map.json) | Finance & Life Skills | 5 |
| [`clear-writing`](maps/clear-writing/map.json) | Communication & Writing | 6 |
| [`comma-mastery`](maps/comma-mastery/map.json) | Communication & Writing | 6 |

---

## Repository Structure

```text
map-anything/
├── app/                     # Shared Web/Desktop UI (HTML, CSS, ESM JS + interactive widgets)
├── maps/                    # Open map catalog (each folder = 1 topic in map.json)
├── core/                    # JSON Schema, DAG validator (verify.mjs), and local server
├── desktop/                 # Native Rust Desktop app (tao + wry + tiny_http)
├── scripts/                 # Static Web bundler (dist-web/)
├── skills/                  # Official skill for AI coding agents to generate new maps
└── .github/workflows/       # CI map validation, GitHub Pages deploy, and Desktop releases
```

---

## Quick Start

### 🌐 Web Version
* **Live:** **[craftlab-ai.github.io/map-anything](https://craftlab-ai.github.io/map-anything/)**
* **Local (zero dependencies):**
```bash
node core/verify.mjs
node core/serve.mjs
```
Open `http://127.0.0.1:4173`.

* **Static Web Build:**
```bash
node scripts/build-web.mjs
```

### 🦀 Rust Desktop App (Offline)
* **Direct download (Windows x64):** **[Download map-anything-desktop-windows-x64.zip](https://github.com/craftlab-ai/map-anything/releases/latest/download/map-anything-desktop-windows-x64.zip)** *(extract the `.zip` and double-click `map-anything-desktop.exe`)* — see all versions in **[Releases](https://github.com/craftlab-ai/map-anything/releases)**.
* **Or build from source:**
```bash
cd desktop
cargo run --release
```

---

## Contributing New Maps
See [CONTRIBUTING.md](CONTRIBUTING.md) and [skills/map-anything/SKILL.md](skills/map-anything/SKILL.md). Check out our open `good first issue` map requests in **[Issues](https://github.com/craftlab-ai/map-anything/issues)**!

## License
[MIT](LICENSE)
