# Arquitetura do cliente

Vite empacota o cliente Three.js e TypeScript com caminhos relativos para o GitHub Pages.

| Camada | Implementação |
| --- | --- |
| Conteúdo | `src/content/aurora.ts` carrega mapa e catálogo. `src/content/schema.ts` valida IDs, resolve referências e deriva colisões |
| Entrada | `src/input/bindings.ts` define as teclas. `src/input/controls.ts` lê teclado e joystick |
| Movimento | `src/game/movement.ts` aplica velocidade, giro, limites e colisões em X/Z |
| Combate | `src/game/combat.ts` valida comandos e resolve tempo, alcance e dano |
| Renderização | `src/rendering/` representa vila, personagem, câmera e alvo |
| Coordenação | `src/game/game.ts` liga simulação, entradas e apresentação. `src/main.ts` atualiza o HUD |

O passo de movimento é limitado a 50 ms e o passo de combate, a 250 ms. A aba oculta pausa a simulação. A lógica de combate depende de dados, posição e tempo, permitindo futura execução autoritativa. O cliente atual é estático. A coleta e sua [persistência experimental](IDLE_SYSTEM.md) ficam arquivadas no código e nos dados.
