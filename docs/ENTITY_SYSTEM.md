# Entidades · Etapa 02

O sistema separa a definição reutilizável da entidade que ocupa uma posição no mundo. Duas árvores podem apontar para a mesma definição e ainda ter posições, rotações e IDs próprios. Definições usam IDs únicos no catálogo e instâncias usam IDs únicos no mapa. Um ID usado como referência deve permanecer estável ao mover ou editar o objeto.

`src/content/entities.json` define os tipos oferecidos pela Vila da Aurora. `src/content/aurora.json` coloca essas entidades no mundo. `src/content/schema.ts` valida as entradas, resolve as referências e retorna `MapContent`. A renderização lê a definição visual e a transformação. O movimento consome os círculos de colisão derivados. As propriedades de coleta continuam no catálogo e no mapa como dados preservados.

A fase atual contempla propriedades estáticas, o veio de cobre preservado como elemento de cenário, um boneco de treino e instâncias de monstros. O jogador tem estado de movimento em `PlayerMotion`, criado a partir do spawn. O perfil de combate é resolvido pelo mapa junto à instância do boneco. `Combat` registra alvos por ID de instância. Atributos finais e vida são próprios de cada alvo. Definições reutilizáveis ficam referenciadas no posicionamento. Trocar de alvo cancela o impacto pendente. Para monstros, `TargetState.position` referencia `MonsterMotion.position`. Cena, alcance e colisores leem essa mesma posição, enquanto o spawn é preservado separadamente. O carregador opera na inicialização, com conteúdo empacotado. Veja [Contratos de dados](DATA_SCHEMAS.md) e [Combate](COMBAT_SYSTEM.md).

Cada instância de monstro escolhe um perfil de comportamento do catálogo e fornece os pontos da rota no mapa. `src/game/monster-behavior.ts` mantém a espera, a etapa da rota e o estado por instância. A posição em execução continua em `MonsterMotion.position`.

A instância escolhe separadamente o perfil de agressividade do catálogo. Posição, colisores e vida seguem sendo compartilhados com os sistemas existentes. O alvo em perseguição é identificado por ID no comportamento da criatura.

Cada instância tem um ciclo de ataque próprio no `MonsterBrain`. `Combat` mantém a vida de Kael e dos monstros, e `src/game/encounter.ts` ordena impactos usando IDs. `player:kael` identifica o jogador no runtime e fica fora do espaço de IDs das instâncias do mapa.

O respawn restaura a mesma instância, com `lifeCycleId` incrementado. `MonsterMotion` reajusta a posição e a orientação no próprio colisor dinâmico. Corpos têm raio efetivo zero e são ignorados por movimento e verificação de spawn. Modelos e esqueletos permanecem em suas vistas existentes.
