# Catálogo dos assets

Os oito ZIPs originais estão em `3dassets/`. As licenças abaixo foram lidas nos arquivos de licença que acompanham cada ZIP.

## GLBs do cliente

Todos os itens desta tabela vêm de pacotes [Quaternius](https://quaternius.com/) distribuídos sob CC0 1.0. Os GLBs incluem suas dependências binárias e texturas.

| Asset | Origem dentro do ZIP | Arquivo do cliente | Animações e compatibilidade |
| --- | --- | --- | --- |
| Patrulheiro masculino | Modular Character Outfits · `Exports/glTF (Godot-Unreal)/Outfits/Male_Ranger.gltf` | `public/assets/ranger.glb` | Rig com `hand_r`. Usa rotações da UAL1 ajustadas às rotações de repouso do patrulheiro |
| Idle, Walk e Run | Universal Animation Library · `Unreal-Godot/UAL1_Standard.glb` | `public/assets/locomotion.glb` | `Idle_Loop`, `Walk_Loop`, `Jog_Fwd_Loop`. Somente rotações, sem translação de raiz |
| Espada de bronze | Fantasy Props MegaKit · `Exports/glTF/Sword_Bronze.gltf` | `public/assets/sword.glb` | Modelo estático anexado a `hand_r` |
| Árvore | Stylized Nature MegaKit · `glTF/CommonTree_1.gltf` | `public/assets/tree.glb` | Modelo estático com colisão no tronco |
| Samambaia | Stylized Nature MegaKit · `glTF/Fern_1.gltf` | `public/assets/fern.glb` | Modelo estático decorativo |
| Rocha | Stylized Nature MegaKit · `glTF/Rock_Medium_1.gltf` | `public/assets/rock.glb` | Modelo estático com colisão circular |

As texturas de cor foram redimensionadas para até 512 px. Normal, rugosidade e oclusão usam materiais simplificados. O terreno, os caminhos, o brasão, os pedestais e os cristais são construídos em código. Os seis GLBs totalizam 2.782.452 bytes.

## Outros recursos locais

| ZIP no diretório `3dassets/` | Categoria e formato | Licença | Animações e estado |
| --- | --- | --- | --- |
| `Characters - Fantasy Races Kit[Standard].zip` | Duas variantes de elfo e duas de orc, GLB/FBX | QAL v1.0 | Rig próprio auditado no GLB. Arquivos reservados para uso local. A licença restringe redistribuição como assets |
| `Fantasy Props MegaKit[Standard].zip` | 94 props, glTF/FBX/OBJ | CC0 1.0 | Espada selecionada. Demais modelos permanecem locais |
| `Medieval Village MegaKit[Standard].zip` | 176 peças de construção, glTF/FBX/OBJ | CC0 1.0 | Modelos estáticos disponíveis para futuras arenas |
| `Modular Character Outfits - Fantasy[Standard].zip` | 24 glTF e equivalentes FBX entre trajes e peças | CC0 1.0 | Traje completo do patrulheiro masculino selecionado. Outros trajes a validar |
| `Stylized Nature MegaKit[Standard].zip` | 68 modelos de vegetação e pedras, glTF/FBX/OBJ | CC0 1.0 | Três modelos estáticos selecionados |
| `Universal Animation Library[Standard].zip` | GLBs e FBXs com e sem root motion | CC0 1.0 | Três clipes selecionados da versão sem root motion |
| `Universal Animation Library 2[Standard].zip` | GLB/FBX e fonte Blender | CC0 1.0 | Clipes como `Idle_Shield_Loop` e `Walk_Carry_Loop`. Sem uso nesta versão |
| `Universal Base Characters[Standard].zip` | Corpos e cabelos, glTF/FBX | CC0 1.0 | Corpos rigados e peças modulares. Sem uso nesta versão |
