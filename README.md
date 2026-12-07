# Map-Anything

**Aprenda qualquer coisa explorando mapas vivos (árvores de habilidades interativas).**

Em vez de listas estáticas ou paredes de texto, cada assunto vira um mapa clicável com pré-requisitos reais, analogias do dia a dia, simuladores interativos e desafios práticos que destravam as próximas etapas.

## Estrutura do Projeto (Web + Desktop)

```text
map-anything/
├── app/            # Interface compartilhada (usada na Web e no Desktop)
├── maps/           # Mapas de aprendizagem (cada pasta = 1 assunto em map.json)
├── core/           # Schema JSON, validador de grafos (verify.mjs) e servidor local
├── desktop/        # Wrapper Desktop (Electron offline usando app/ + maps/)
├── scripts/        # Build estático da versão Web (dist-web/)
└── skills/         # Skill para assistentes de IA criarem novos mapas no padrão
```

## Mapas incluídos
| Mapa | Área | Etapas |
| :--- | :--- | :---: |
| `logica-programacao` | Tecnologia & Programação | 6 |
| `pt-sem-decoreba` | Comunicação & Escrita | 6 |
| `fraude-bancaria` | Dados, IA & Bancos | 5 |

## Como rodar

### Versão Web (Online e Local)
* **Online (GitHub Pages):** https://marlon-agents.github.io/map-anything/

```bash
node core/verify.mjs
node core/serve.mjs
```
Abra `http://127.0.0.1:4173` no navegador.

### Gerar build Web estático (GitHub Pages / Netlify / Vercel)
```bash
node scripts/build-web.mjs
```
Gera a pasta `dist-web/` pronta para publicação estática.

### Versão Desktop (Offline)
```bash
cd desktop
npm install
npm start
```

## Criar um novo mapa (manual ou com IA)
Veja [CONTRIBUTING.md](CONTRIBUTING.md) e a skill em [skills/map-anything/SKILL.md](skills/map-anything/SKILL.md).

## Licença
MIT
