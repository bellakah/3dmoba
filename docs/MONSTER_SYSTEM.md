# Monstros · Etapa 04.1

Três **Espectros da Trilha** ocupam a trilha a leste da praça da Vila da Aurora. Cada um pode ser selecionado pelo modelo ou pelo marcador. O HUD mostra nome, nível e vida. Aproxime Kael usando os controles existentes e ataque manualmente. A criatura derrotada permanece no mapa com zero de vida até recarregar a sessão. O boneco de treino continua disponível e pode ser reiniciado.

- `src/content/entities.json` guarda a definição compartilhada, com atributos, escala, velocidade e referências visuais.
- `src/content/monster-assets.json` associa o ID visual a um GLB, biblioteca de animação, nomes de clipes reconhecidos e cor.
- `src/content/aurora.json` guarda IDs, posições e escalas das instâncias.
- `src/content/schema.ts` valida e resolve os dados. Cada estado em `src/game/combat.ts` guarda posição da instância, definição, atributos finais e vida própria.
- `src/rendering/target.ts` cria uma cópia do esqueleto, materiais por instância, animação de repouso, círculo de seleção e feedback do golpe.

A apresentação reutiliza o patrulheiro CC0 com coloração esverdeada. É um visual humanoide provisório. Os modelos de orc e elfo da biblioteca local têm restrições de redistribuição como assets e ficaram de fora do cliente. Os clipes de movimento catalogados são referências para etapas futuras. Somente o repouso é executado.

Velocidade, ataque, alcance e intervalo estão validados como dados para o futuro comportamento do monstro. A Etapa 04.1 usa a vida e a defesa no combate recebido. Patrulha, agressividade, perseguição, ataque próprio, apresentação definitiva da morte, respawn, XP e loot seguem a divisão do [roadmap](../ROADMAP.md). O [editor](EDITOR_ROADMAP.md) usará o mesmo contrato.
