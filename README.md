<div align="center">

<h1>Map-Anything</h1>

<p><strong>Aprenda qualquer coisa explorando mapas vivos — na Web e no Desktop (Rust).</strong></p>

[![Live Web](https://img.shields.io/badge/Web-Abrir%20Ao%20Vivo-2563EB?style=flat&logo=googlechrome&logoColor=white)](https://marlon-agents.github.io/map-anything/)
[![Download Desktop](https://img.shields.io/badge/Desktop-Baixar%20Windows%20(.zip)-EA580C?style=flat&logo=rust&logoColor=white)](https://github.com/marlon-agents/map-anything/releases/latest/download/map-anything-desktop-windows-x64.zip)
[![Verify Maps](https://img.shields.io/github/actions/workflow/status/marlon-agents/map-anything/verify.yml?style=flat&logo=githubactions&logoColor=white&label=Verify%20Maps)](https://github.com/marlon-agents/map-anything/actions/workflows/verify.yml)
[![Deploy Pages](https://img.shields.io/github/actions/workflow/status/marlon-agents/map-anything/pages.yml?style=flat&logo=githubpages&logoColor=white&label=Web%20Deploy)](https://github.com/marlon-agents/map-anything/actions/workflows/pages.yml)
[![Rust Desktop](https://img.shields.io/badge/Desktop-Rust%20%28tao%20%2B%20wry%29-EA580C?style=flat&logo=rust&logoColor=white)](#-versão-desktop-em-rust-offline)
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
      <img src="assets/preview-logic.png" alt="Mapa Lógica de Programação" width="100%" /><br/>
      <strong>Lógica de Programação do Zero</strong> — simulador de código ao vivo e árvore de pré-requisitos.
    </td>
    <td width="50%" valign="top">
      <img src="assets/preview-portuguese.png" alt="Mapa Português Sem Decoreba" width="100%" /><br/>
      <strong>Português Sem Decoreba</strong> — laboratório interativo de vírgula, crase e escrita limpa.
    </td>
  </tr>
</table>

---

Em vez de listas estáticas ou paredes de texto, o **Map-Anything** transforma qualquer tema em uma **árvore de habilidades interativa** com pré-requisitos reais, analogias do cotidiano, simuladores dentro de cada etapa e desafios que destravam o próximo nível.

## Por que usar?
* **Visão do todo:** você enxerga o assunto inteiro conectado (`Trancado` → `Liberado` → `Dominado`).
* **3 camadas por etapa:** **1. Intuição (+ Analogia)**, **2. Na Prática (widgets interativos)** e **3. Aprofundar**.
* **Aprenda qualquer coisa na hora:** clique em **`+ Criar mapa`** na barra superior para gerar mapas novos via IA (API OpenAI/Gemini ou grátis colando o prompt em qualquer chat de IA).
* **Web + Desktop Rust:** mesma interface compartilhada rodando no navegador (GitHub Pages) e em app nativo Rust (`tao` + `wry`).

---

## Mapas incluídos
| Mapa | Área | Etapas |
| :--- | :--- | :---: |
| [`logica-programacao`](maps/logica-programacao/map.json) | Tecnologia & Programação | 6 |
| [`pt-sem-decoreba`](maps/pt-sem-decoreba/map.json) | Comunicação & Escrita | 6 |
| [`uso-da-virgula`](maps/uso-da-virgula/map.json) | Comunicação & Escrita | 6 |
| [`sql-na-pratica`](maps/sql-na-pratica/map.json) | Dados & Engenharia | 5 |
| [`git-github`](maps/git-github/map.json) | Tecnologia & Programação | 5 |
| [`financas-pessoais`](maps/financas-pessoais/map.json) | Finanças & Vida Adulta | 5 |
| [`fraude-bancaria`](maps/fraude-bancaria/map.json) | Dados, IA & Bancos | 5 |

---

## Arquitetura do Repositório

```text
map-anything/
├── app/                     # Interface Web/Desktop compartilhada (HTML, CSS, ESM JS + widgets)
├── maps/                    # Catálogo aberto de mapas (cada pasta = 1 assunto em map.json)
├── core/                    # JSON Schema, validador de grafos (verify.mjs) e servidor local
├── desktop/                 # App Desktop nativo em Rust (tao + wry + tiny_http)
├── scripts/                 # Empacotador estático para Web (dist-web/)
├── skills/                  # Skill oficial para coding agents gerarem novos mapas
└── .github/workflows/       # CI (validação de mapas) + Deploy automático no GitHub Pages
```

---

## Como rodar

### 🌐 Versão Web
* **Ao vivo:** **[marlon-agents.github.io/map-anything](https://marlon-agents.github.io/map-anything/)**
* **Local (sem instalar dependências):**
```bash
node core/verify.mjs
node core/serve.mjs
```
Abra `http://127.0.0.1:4173`.

* **Gerar build estático:**
```bash
node scripts/build-web.mjs
```

### 🦀 Versão Desktop em Rust (Offline)
* **Download direto (Windows x64):** **[Baixar map-anything-desktop-windows-x64.zip](https://github.com/marlon-agents/map-anything/releases/latest/download/map-anything-desktop-windows-x64.zip)** *(extraia o `.zip` e dê dois cliques em `map-anything-desktop.exe`)* — veja também todas as versões em **[Releases](https://github.com/marlon-agents/map-anything/releases)**.
* **Ou compilar do código-fonte:**
```bash
cd desktop
cargo run --release
```

---

## Contribuir com novos mapas
Veja [CONTRIBUTING.md](CONTRIBUTING.md) e a skill em [skills/map-anything/SKILL.md](skills/map-anything/SKILL.md).

## Licença
[MIT](LICENSE)
