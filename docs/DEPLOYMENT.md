# Publicação

O [repositório 3dmoba](https://github.com/bellakah/3dmoba) usa **Settings → Pages → Source → GitHub Actions**. O workflow `.github/workflows/pages.yml` roda em pushes para `main` e por acionamento manual.

O job de build instala dependências com `npm ci`, executa os testes e chama `npm run build`, incluindo a verificação de tipos. O job de deploy publica `dist/` no ambiente `github-pages`.

A opção `base: './'` do Vite e `import.meta.env.BASE_URL` no carregador mantêm JS, CSS e GLBs relativos à página. O endereço esperado para este repositório é [bellakah.github.io/3dmoba](https://bellakah.github.io/3dmoba/).

Após o deploy, confirme o resultado em [Actions](https://github.com/bellakah/3dmoba/actions). Abra o URL do ambiente, aguarde os seis GLBs, clique em **Jogar**, teste os controles e confira o console.
