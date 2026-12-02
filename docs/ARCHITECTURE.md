# Arquitetura do cliente

O cliente mantém Three.js, TypeScript, Vite e GitHub Pages. O caminho base relativo permite que HTML, CSS, JS e GLBs funcionem no subdiretório do projeto.

| Camada | Arquivo e responsabilidade |
| --- | --- |
| Conteúdo | `src/content/aurora.ts` carrega os JSONs. `src/content/schema.ts` valida o mapa, resolve definições e deriva colisões |
| Entrada | `src/input/controls.ts` lê teclado e joystick |
| Movimento | `src/game/movement.ts` resolve velocidade, giro e colisões em X/Z |
| Atividade | `src/game/mining.ts` controla aproximação, ciclos e recompensas |
| Persistência | `src/game/save.ts` lê e grava o inventário e XP em armazenamento local |
| Renderização | `src/rendering/village.ts`, `hero.ts` e `camera.ts` representam o mundo, a pose e o acompanhamento |
| Coordenação | `src/game/game.ts` entrega o mapa resolvido à simulação e à cena e conecta loop, iluminação, marcador e ciclo de vida |
| Interface | `src/main.ts`, `index.html` e `src/style.css` ligam carregamento, HUD e ações |

A simulação de posição limita o passo a 50 ms e a atividade limita o tempo contabilizado por quadro a 250 ms. Ocultar a aba pausa a contagem. Equipamentos, progressão, combate e economia devem manter dados independentes da cena, de forma que o backend possa assumir cálculos autoritativos. GitHub Pages hospeda o cliente estático. Contas, banco de dados e servidor entram em infraestrutura própria.
