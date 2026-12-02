# Atividades idle

O veio de cobre é a primeira atividade. Interaja a até 5,8 unidades e Kael tenta se aproximar até 2,15 unidades. Se uma construção bloquear a linha direta, aproxime-se manualmente por outro lado. Mover-se ou apertar **Interromper** cancela a tentativa e zera a fração da ação atual.

Cada ação leva 3 segundos e entrega 1 minério de cobre e 10 XP de mineração. O protótipo acrescenta um nível visual a cada 50 XP. Duração, recompensa e alcance ficam em `src/content/entities.json`. O mapa informa a posição do veio. A simulação em `src/game/mining.ts` funciona independentemente de Three.js.

`src/game/save.ts` registra a versão do formato, minério e XP no armazenamento local ao fim de cada ciclo. O progresso parcial se perde ao fechar a página e a aba oculta pausa a atividade. O saldo é experimental, restrito ao navegador e editável pelo usuário. A versão com backend deve registrar atividade, início, velocidade, custos e limites no servidor e calcular recompensas com tempo autoritativo.
