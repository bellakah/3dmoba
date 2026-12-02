# Cliente do jogo

`main.ts` inicia o jogo e liga o HUD. `config.ts` contém parâmetros do jogador, da câmera e da qualidade gráfica. `content/` contém o mapa e o catálogo versionados, incluindo a posição do veio e as regras de mineração.

- `game/movement.ts` resolve movimento e colisões.
- `game/combat.ts` valida comandos e calcula alcance, tempo e dano.
- `game/mining.ts` e `game/save.ts` preservam a atividade e o formato de save do experimento suspenso.
- `game/game.ts` coordena a atualização e conecta simulação e cena.
- `input/` traduz teclado e toque.
- `rendering/` carrega os GLBs e desenha vila, personagem e câmera.

Veja a [arquitetura](../docs/ARCHITECTURE.md) para responsabilidades e ciclo de execução.
