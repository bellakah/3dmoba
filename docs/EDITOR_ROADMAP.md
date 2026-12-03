# Editores · PLANEJADO

Os editores serão entregues depois da validação dos formatos no jogo. A interface visual deverá ler, validar, pré-visualizar quando aplicável e exportar os mesmos documentos consumidos pelo runtime. IDs existentes devem continuar válidos após edição ou movimentação. Um arquivo inválido precisa indicar o problema e preservar a última versão utilizável.

| Editor | Etapa | Funções previstas |
| --- | --- | --- |
| [Mapas](MAP_SYSTEM.md) | 09 | Criar, carregar e salvar mapas. Editar terreno, vegetação, iluminação, posição 3D, rotação, escala, colisões, NPCs, monstros, recursos, regiões, zonas, spawns e portais. Pré-visualizar antes de publicar |
| [Monstros](MONSTER_SYSTEM.md) | 10 | Configurar atributos, modelo, animações, comportamento, combate, loot, XP e respawn |
| [NPCs](NPC_SYSTEM.md) | 10 | Configurar identidade, modelo, animações, diálogo, condições, comércio, funções e quests disponíveis |
| [Quests](QUEST_SYSTEM.md) | 10 | Editar NPCs de início e fim, requisitos, objetivos, quantidades, condições, dependências, recompensas e repetição |
| [Itens](ITEM_SYSTEM.md) | 10 | Editar catálogo, ícones, modelos, raridades, atributos, requisitos, pilhas, negociação e slots |

Monstros já usam IDs estáveis, referências a assets, posições e atributos validados. O editor de monstros deverá chamar a validação do próprio jogo para esses dados. O comportamento já tem contrato em uso. As recompensas passam a ser editáveis quando seu contrato entrar no cliente.

O editor de monstros terá campos para velocidade, raio de colisão, modelo e animações. O de mapas usará spawn e orientação inicial existentes. O editor de monstros configurará os perfis, o raio, as esperas e a política de recuperação. O editor de mapas selecionará o perfil por instância e permitirá ordenar os pontos de patrulha com a validação de limites do jogo.

Cada editor de conteúdo tem autorização e teste próprios. O critério comum é carregar, editar, salvar, reabrir e executar conteúdo válido no jogo sem converter para um formato paralelo.

O editor de monstros poderá configurar perfis de agressividade, raios, intervalo, duração e recuperação de bloqueios com a validação compartilhada. O editor de mapas poderá visualizar a área de detecção em torno da posição do monstro e o limite de perseguição em torno do spawn, junto com as rotas.

O editor de monstros poderá editar ataque e defesa física, alcance, intervalo, clipe de ataque e fase de contato. A prévia do clipe deverá marcar a fase de contato e usar a validação de compatibilidade do catálogo. Agressividade e limites de perseguição continuam nos perfis existentes.

O editor de monstros poderá escolher a animação de morte ou a queda de reserva, a duração da apresentação, a janela visível, o prazo de respawn, a habilitação e a espera entre verificações. O editor de mapas poderá configurar o spawn, a orientação e exibir a margem do colisor. Ambos usarão as regras de `src/content/schema.ts`.
