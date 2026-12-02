# Mapas · Carregamento atual

A Vila da Aurora é selecionada na inicialização por `src/content/aurora.ts`. Vite empacota os JSONs e o carregador valida o mapa e o catálogo antes de `startGame` criar o cenário. O mapa define limites, spawn e instâncias. A simulação e `src/rendering/village.ts` recebem o mesmo mundo resolvido.

O mapa atual tem terreno plano, coordenadas X/Z e colisões circulares derivadas das entidades. Casas, poço e vegetação podem ser reposicionados nos dados. O terreno decorativo, a trilha, a iluminação e a montagem dos modelos continuam no código de renderização. O cliente oferece uma região e um boneco de treino. O veio preservado integra o cenário.

**PLANEJADO**. Acrescentar terreno, vegetação configurável, iluminação, zonas, spawn de NPCs e monstros, recursos adicionais e portais quando houver uso no jogo. O [editor de mapas](EDITOR_ROADMAP.md) deverá ler e salvar os [contratos](DATA_SCHEMAS.md), validar referências e usar a renderização do jogo para a prévia.
