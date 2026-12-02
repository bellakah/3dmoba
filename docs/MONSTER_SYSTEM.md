# Monstros · Etapas 04.1 e 04.2

Três **Espectros da Trilha** ocupam a trilha a leste da praça da Vila da Aurora. Cada um pode ser selecionado pelo modelo ou pelo marcador. O HUD mostra nome, nível e vida. Aproxime Kael usando os controles existentes e ataque manualmente. A criatura derrotada permanece no mapa com zero de vida até recarregar a sessão. O boneco de treino continua disponível e pode ser reiniciado.

- `src/content/entities.json` guarda a definição compartilhada, com atributos, escala, velocidade e referências visuais.
- `src/content/monster-assets.json` associa o ID visual a um GLB, biblioteca de animação, nomes de clipes reconhecidos e cor.
- `src/content/aurora.json` guarda IDs, posições e escalas das instâncias.
- `src/content/schema.ts` valida e resolve os dados. Cada estado em `src/game/combat.ts` guarda posição da instância, definição, atributos finais e vida própria.
- `src/rendering/target.ts` cria uma cópia do esqueleto, materiais por instância, animação de repouso, círculo de seleção e feedback do golpe.

A apresentação reutiliza o patrulheiro CC0 com coloração esverdeada. É um visual humanoide provisório. Os modelos de orc e elfo da biblioteca local têm restrições de redistribuição como assets e ficaram de fora do cliente. Os clipes de repouso, caminhada e corrida respondem ao estado real da instância. Em produção, os espectros permanecem em repouso.

A velocidade já é usada na locomoção. Ataque, alcance e intervalo ficam disponíveis nos dados para etapas futuras. A Etapa 04.1 usa a vida e a defesa no combate recebido. Patrulha, agressividade, perseguição, ataque próprio, apresentação definitiva da morte, respawn, XP e loot seguem a divisão do [roadmap](../ROADMAP.md). O [editor](EDITOR_ROADMAP.md) usará o mesmo contrato.

## Movimentação de desenvolvimento

Em `npm run dev`, entre na vila e abra **Depuração de monstros**. Escolha a instância pelo ID, informe X e Z e use **Caminhar**, **Correr** ou **Parar**. O painel mostra estado, coordenadas e ângulo em radianos. O build de produção exclui o painel.

`src/game/monster-motion.ts` registra spawn, posição, direção, ângulo, destino e estado por criatura. A caminhada usa `speed`, e a corrida usa `speed × 1,6`. As ordens seguem em linha reta até o destino, limitado pelo raio e pelo tamanho do mapa. O teste varre cada segmento contra círculos sólidos e para ao encontrar um bloqueio. A seleção e os números de dano acompanham a posição da instância. Derrotas interrompem o movimento. A animação usa o esqueleto próprio de cada instância, sem deslocamento de raiz. Áreas e rotas de patrulha seguem planejadas.
