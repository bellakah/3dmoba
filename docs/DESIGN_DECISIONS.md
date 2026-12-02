# Decisões de design

| Fase | Direção | Motivo e resultado |
| --- | --- | --- |
| MOBA | Arena com personagem, câmera e controles | Primeiro protótipo para validar a tecnologia e a publicação. Recuperável na [branch de backup do MOBA](https://github.com/bellakah/3dmoba/tree/backup-moba-v0.0.1) |
| Experimento Idle | Vila, coleta e combate automáticos | Testou o ciclo de atividades e estabeleceu os contratos de mapas, entidades, combate e salvamento. Recuperável na [branch de backup do Idle](https://github.com/bellakah/3dmoba/tree/backup-idle-pre-manual), conferida no commit `2f4a688` |
| MMORPG tradicional | Exploração, combate por comando e evolução do personagem | A ação direta do jogador passa a orientar a experiência. O protótipo usa o cenário, a tecnologia, os contratos JSON e o deploy existentes |

A Etapa 03.1 preserva movimento, câmera, colisões, seleção, atributos, dano, animações, barras e feedback. Guarda os dados de mineração e os módulos de coleta e persistência do experimento. Combate automático, mineração automática, progressão offline, profissões e RMT estão suspensos. O [roadmap oficial](../ROADMAP.md) define a ordem e a necessidade de autorização.

O cliente tradicional deixa a chave `arcana-idle.save.v1` intacta. Ela continua no armazenamento da mesma origem e pode ser lida pela implementação anterior. A estrutura experimental de inventário fica preservada no código. A Etapa 06 definirá sua evolução.
