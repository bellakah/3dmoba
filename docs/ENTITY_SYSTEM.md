# Entidades · Etapa 02

O sistema separa a definição reutilizável da entidade que ocupa uma posição no mundo. Duas árvores podem apontar para a mesma definição e ainda ter posições, rotações e IDs próprios. Definições usam IDs únicos no catálogo e instâncias usam IDs únicos no mapa. Um ID usado como referência deve permanecer estável ao mover ou editar o objeto.

`src/content/entities.json` define os tipos oferecidos pela Vila da Aurora. `src/content/aurora.json` coloca essas entidades no mundo. `src/content/schema.ts` valida as entradas, resolve as referências e retorna `MapContent`. A renderização lê a definição visual e a transformação. O movimento consome os círculos de colisão derivados. A mineração recebe a instância selecionada e suas regras.

A fase atual contempla propriedades estáticas e o veio de cobre. O jogador tem estado dinâmico em `PlayerMotion`, criado a partir do spawn. As regras para atribuir vida, comportamento e estado mutável a outros atores serão adicionadas junto a cada sistema autorizado. O carregador atual opera na inicialização, com conteúdo empacotado. Os [contratos de dados](DATA_SCHEMAS.md) definem o formato aceito.
