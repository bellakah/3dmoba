# Arquitetura do cliente

O cliente usa Vite com caminho base relativo e Three.js com renderização WebGL 2. `main.ts` coordena carregamento, interface e ciclo de vida. Após os seis modelos carregarem, `startGame` constrói a cena e apresenta a arena atrás do menu.

| Camada | Responsabilidade |
| --- | --- |
| Entrada | `Controls` retorna `{ x, z, walk }` a partir de teclado ou joystick |
| Simulação | `PlayerMotion` recebe entrada e delta, resolve movimento e colisões em X/Z e informa posição, direção e estado de locomoção |
| Renderização | `HeroView` aplica o estado à pose, `ArenaCamera` suaviza o acompanhamento e `createArena` instancia o terreno e a decoração |
| Interface | DOM controla inicialização, configurações, HUD, FPS e recuperação de erros |

A simulação limita o delta a 50 ms para reduzir saltos após inatividade e simplificar as colisões. O cliente usa instancing no piso e na mureta, materiais compartilhados e texturas embutidas nos GLBs. O loop reaproveita vetores e o objeto de entrada. O descarte remove listeners, canvas, mixer, texturas e geometrias.

Para adicionar um obstáculo, declare o centro e raio em `src/config.ts` e sincronize sua representação em `src/rendering/arena.ts`. Para substituir o herói, confira a orientação do modelo, os alvos das animações, o encaixe da arma e os testes de assets.
