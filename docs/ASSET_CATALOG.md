# Catálogo dos assets

Os oito ZIPs originais estão em `3dassets/`. As licenças abaixo foram lidas nos arquivos de licença que acompanham cada ZIP.

## GLBs do cliente

Todos os itens desta tabela vêm de pacotes [Quaternius](https://quaternius.com/) distribuídos sob CC0 1.0. Os GLBs incluem suas dependências binárias e texturas.

| Asset | Origem dentro do ZIP | Arquivo do cliente | Animações e compatibilidade |
| --- | --- | --- | --- |
| Patrulheiro masculino | Modular Character Outfits · `Exports/glTF (Godot-Unreal)/Outfits/Male_Ranger.gltf` | `public/assets/ranger.glb` | Rig com `hand_r`. Usa rotações da UAL1 ajustadas às rotações de repouso do patrulheiro |
| Idle, Walk e Run | Universal Animation Library · `Unreal-Godot/UAL1_Standard.glb` | `public/assets/locomotion.glb` | `Idle_Loop`, `Walk_Loop`, `Jog_Fwd_Loop`. Somente rotações, sem translação de raiz |
| Picareta de bronze | Fantasy Props MegaKit · `Exports/glTF/Pickaxe_Bronze.gltf` | `public/assets/pickaxe.glb` | Modelo rígido anexado a `hand_r`. Usa o atlas já preparado para a espada do MOBA |
| Golpe de ferramenta | Universal Animation Library 2 · `Unreal-Godot/UAL2_Standard.glb` | `public/assets/mining.glb` | Rotações de `TreeChopping_Loop` adaptadas ao rig e ao ciclo da mineração |
| Boneco de treino | Fantasy Props MegaKit · `Exports/glTF/Dummy.gltf` | `public/assets/training-dummy.glb` | Modelo estático com três mapas de cor de até 256 px |
| Espada de bronze | Fantasy Props MegaKit · `Exports/glTF/Sword_Bronze.gltf` | `public/assets/sword.glb` | Modelo rígido com encaixe em `hand_r` |
| Ataque de espada | Universal Animation Library · `Unreal-Godot/UAL1_Standard.glb` | `public/assets/combat.glb` | Rotações de `Sword_Attack` ajustadas à pose de repouso do patrulheiro |
| Árvore | Stylized Nature MegaKit · `glTF/CommonTree_1.gltf` | `public/assets/tree.glb` | Modelo estático com colisão no tronco |
| Samambaia | Stylized Nature MegaKit · `glTF/Fern_1.gltf` | `public/assets/fern.glb` | Modelo estático decorativo |
| Rocha | Stylized Nature MegaKit · `glTF/Rock_Medium_1.gltf` | `public/assets/rock.glb` | Modelo estático com colisão circular |

As texturas de cor foram redimensionadas para até 512 px. Normal, rugosidade e oclusão usam materiais simplificados. O terreno, as casas, o poço, o caminho e os cristais de cobre são construídos em código. As definições e posições das entidades usam os [dados do mapa](MAP_SYSTEM.md). O cliente carrega nove GLBs com os espectros atuais. O Espectro da Trilha reutiliza `ranger.glb` e `locomotion.glb` com rig clonado, coloração esverdeada e `Idle_Loop`, `Walk_Loop` e `Jog_Fwd_Loop`. A locomoção usa apenas rotações, com transição de 160 ms e ajuste de cadência pela velocidade e escala. O visual humanoide é provisório. Nenhum GLB adicional foi incluído na 04.1. A picareta e a animação de coleta permanecem disponíveis no repositório para o experimento suspenso.

## Outros recursos locais

| ZIP no diretório `3dassets/` | Categoria e formato | Licença | Animações e estado |
| --- | --- | --- | --- |
| `Characters - Fantasy Races Kit[Standard].zip` | Duas variantes de elfo e duas de orc, GLB/FBX | QAL v1.0 | Rig próprio auditado no GLB. Arquivos reservados para uso local. A licença restringe redistribuição como assets |
| `Fantasy Props MegaKit[Standard].zip` | 94 props, glTF/FBX/OBJ | CC0 1.0 | Picareta, espada de bronze e boneco de treino selecionados |
| `Medieval Village MegaKit[Standard].zip` | 176 peças de construção, glTF/FBX/OBJ | CC0 1.0 | Peças estáticas disponíveis para expansão da vila |
| `Modular Character Outfits - Fantasy[Standard].zip` | 24 glTF e equivalentes FBX entre trajes e peças | CC0 1.0 | Traje completo do patrulheiro masculino selecionado. Outros trajes a validar |
| `Stylized Nature MegaKit[Standard].zip` | 68 modelos de vegetação e pedras, glTF/FBX/OBJ | CC0 1.0 | Três modelos estáticos selecionados |
| `Universal Animation Library[Standard].zip` | GLBs e FBXs com e sem root motion | CC0 1.0 | Três clipes selecionados da versão sem root motion |
| `Universal Animation Library 2[Standard].zip` | GLB/FBX e fonte Blender | CC0 1.0 | Rotações de `TreeChopping_Loop` selecionadas para mineração |
| `Universal Base Characters[Standard].zip` | Corpos e cabelos, glTF/FBX | CC0 1.0 | Corpos rigados e peças modulares. Sem uso nesta versão |

### Ataque dos espectros

Os espectros reutilizam `Sword_Attack` de `public/assets/combat.glb` e a espada de bronze CC0 de `public/assets/sword.glb`, ambos já distribuídos para Kael. O mesmo rig aceita os canais de rotação. Cada espectro usa sua própria cópia da espada no osso `hand_r` e seu próprio mixer. A pose segue o tempo da simulação e o contato ocorre a 42% do clipe. O clipe tem somente rotações, sem deslocamento de raiz.

### Morte dos espectros

`public/assets/monster-death.glb` contém `Death01`, extraído do arquivo local `Universal Animation Library[Standard].zip` da Quaternius, `Unreal-Godot/UAL1_Standard.glb`, sob CC0 1.0. O recorte guarda os 65 canais de rotação e a descida vertical do quadril em Z local, que o rig mapeia para Y no mundo. Canais de escala e deslocamento horizontal foram retirados. A pose é amostrada na duração definida pelo jogo e permanece no último quadro até desaparecer. Nenhum recurso pago foi adquirido.
