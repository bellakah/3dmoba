# Destruição Arcana · 3dmoba

Protótipo de mini-MOBA 3D de fantasia para navegador. A v0.0.1 permite explorar uma arena simétrica no campo de treino com Kael, o Patrulheiro da Aurora.

- [Repositório público](https://github.com/bellakah/3dmoba)
- Acompanhe o [deploy](https://github.com/bellakah/3dmoba/actions) do jogo. O endereço esperado é [GitHub Pages](https://bellakah.github.io/3dmoba/).

## Rodar no computador

Instale Node.js 22.18+ e use um navegador com WebGL 2. Na pasta do projeto:

```sh
npm ci
npm run dev
```

Abra a URL mostrada pelo Vite e clique em **Jogar**.

| Comando | Função |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run check` | Verificação de tipos |
| `npm test` | Testes de movimento, colisões e assets |
| `npm run build` | Verificação de tipos e build em `dist/` |
| `npm run preview` | Servidor para conferir o build |

## Jogar

Use **WASD** ou as **setas**. Segure **Shift** para caminhar. No celular, arraste o joystick na direção desejada. Um deslocamento menor aciona a caminhada. O menu **Configurações** oferece qualidade gráfica e contador de FPS.

A arena tem duas bases com cristais decorativos, caminhos, obstáculos, vegetação, plataforma central e espaços para futuros acampamentos. A vida do HUD serve como demonstração. O modo 3v3, combate e objetivo dos cristais integram versões futuras.

## Estrutura

- [src/](src/README.md) contém o cliente e a lógica de movimento.
- [docs/](docs/README.md) reúne a documentação e o catálogo dos assets.
- `public/assets/` contém os GLBs usados em tempo de execução.
- `tests/` contém os testes automatizados.
- `.github/workflows/pages.yml` configura o build e o deploy.
