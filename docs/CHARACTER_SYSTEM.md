# Personagens e equipamentos

Kael usa o patrulheiro masculino completo de Modular Character Outfits. Seu rig de 65 ossos é a referência da v0.0.1. O motor ajusta as rotações das bibliotecas UAL1 e UAL2 à pose de repouso do patrulheiro. Os testes conferem todos os alvos de animação e a existência de `hand_r`.

| ID | Modelo | Categoria e slot | Rig e encaixe | Material | Licença | Estado |
| --- | --- | --- | --- | --- | --- | --- |
| `bronze-pickaxe` | `public/assets/pickaxe.glb` | Ferramenta, mão direita | Rígido, `hand_r` do patrulheiro | Atlas do Fantasy Props | CC0 1.0 | Preservada para o experimento suspenso |

Os 65 nomes e pais dos ossos coincidem entre o patrulheiro, os braços modulares e o corpo masculino Universal Base. Os braços têm as mesmas transformações de repouso do patrulheiro. No corpo Universal Base, 56 ossos divergem em pelo menos uma transformação exportada.

**PLANEJADO · Etapa 12**. A modularização poderá definir slots para elmo, tronco, pernas, luvas, botas, ombreiras, arma, escudo, mochila, ferramenta e acessórios. Partes rígidas usam pontos de conexão e transformações por item. Partes deformáveis precisam de validação de pesos, matrizes de bind e partes do corpo a ocultar. Variantes de material podem reutilizar a geometria.
