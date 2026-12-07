# Contribuindo com novos mapas

Você pode adicionar um mapa sobre **qualquer assunto** em poucos minutos:

1. Crie uma pasta em `maps/<nome-do-mapa>/` (use letras minúsculas e hífen, ex: `sql-na-pratica`).
2. Crie o arquivo `maps/<nome-do-mapa>/map.json` seguindo `core/schema.json` (ou peça para seu assistente de IA seguir `skills/map-anything/SKILL.md`).
3. Garanta que:
   - `id` tem o mesmo nome da pasta;
   - existe ao menos 1 etapa inicial com `"requires": []`;
   - não há ciclos de dependência entre etapas;
   - cada etapa tem `intuition`, `analogy`, `practice`, `deep` e `checkpoint`.
4. Valide antes de abrir o PR:

```bash
node core/verify.mjs
```
