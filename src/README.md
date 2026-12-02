# Cliente do jogo

`main.ts` inicia os controles, carrega os modelos e liga os elementos da interface. `config.ts` guarda parâmetros ajustáveis. `game/movement.ts` tem a simulação de movimento sem Three.js e `game/game.ts` mantém o loop e conecta entrada, cena e câmera.

`input/` traduz eventos de teclado e toque. `rendering/` responde pelo carregador GLB, animação, arena e câmera. Mantenha as regras de movimento em `game/` e apresente as mudanças em `rendering/`. Veja [Arquitetura](../docs/ARCHITECTURE.md) para o fluxo entre módulos.
