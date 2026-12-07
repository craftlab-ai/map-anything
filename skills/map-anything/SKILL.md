---
name: map-anything
description: Cria e valida novos mapas interativos de aprendizagem no padrão do repositório Map-Anything.
---

# Como criar um novo mapa no Map-Anything

Quando o usuário pedir um mapa para aprender qualquer assunto:

1. **Alinhar o foco (3 perguntas rápidas):**
   - Qual é o nível atual do usuário (iniciante, intermediário, prático)?
   - Qual é o objetivo real (dia a dia, prova, trabalho, projeto)?
   - Idioma preferido (`pt-BR` ou `en`).

2. **Desenhar a árvore de habilidades (DAG sem ciclos):**
   - Crie de **5 a 8 etapas** conectadas por `requires` (ao menos 1 raiz com `requires: []`).
   - Defina `position: { col, row }` para que as dependências fluam da esquerda (`col: 0`) para a direita sem sobreposição.

3. **Escrever cada nó com 3 camadas + prática:**
   - `levels.intuition`: explicação clara em 2–4 linhas, sem jargão desnecessário.
   - `levels.analogy`: analogia curta do cotidiano.
   - `levels.practice`: erro comum ou aplicação real + `widget` interativo (`comma-toggle`, `word-swap`, `text-trimmer` ou `tradeoff-slider`).
   - `levels.deep`: nuances, exceções ou detalhes avançados.
   - `checkpoint`: 1 cenário de decisão real com `options`, `answer` (índice) e `explanation`.

4. **Salvar e validar:**
   - Salve em `maps/<slug>/map.json` (onde `<slug>` bate exatamente com o campo `id`).
   - Execute `node core/verify.mjs` e corrija qualquer erro antes de abrir no navegador.
