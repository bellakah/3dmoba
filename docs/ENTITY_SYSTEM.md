# Entidades · Etapa 02

O sistema separa a definição reutilizável da entidade que ocupa uma posição no mundo. Duas árvores podem apontar para a mesma definição e ainda ter posições, rotações e IDs próprios. Definições usam IDs únicos no catálogo e instâncias usam IDs únicos no mapa. Um ID usado como referência deve permanecer estável ao mover ou editar o objeto.

`src/content/entities.json` define os tipos oferecidos pela Vila da Aurora. `src/content/aurora.json` coloca essas entidades no mundo. `src/content/schema.ts` valida as entradas, resolve as referências e retorna `MapContent`. A renderização lê a definição visual e a transformação. O movimento consome os círculos de colisão derivados. As propriedades de coleta continuam no catálogo e no mapa como dados preservados.

A fase atual contempla propriedades estáticas, o veio de cobre preservado como elemento de cenário e um boneco de treino. O jogador tem estado de movimento em `PlayerMotion`, criado a partir do spawn. O perfil de combate é resolvido pelo mapa junto à instância do boneco. `Combat` mantém atributos finais, vida atual, seleção e ciclo de ataque separados das definições reutilizáveis. O carregador opera na inicialização, com conteúdo empacotado. Veja [Contratos de dados](DATA_SCHEMAS.md) e [Combate](COMBAT_SYSTEM.md).
