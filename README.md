# Destruição Arcana

Destruição Arcana é um protótipo de MMORPG 3D tradicional de fantasia medieval para navegador. Explore a Vila da Aurora e pratique combate manual com Kael.

- [Jogar no navegador](https://bellakah.github.io/3dmoba/)
- [Repositório](https://github.com/bellakah/3dmoba)
- [Histórico de publicação](https://github.com/bellakah/3dmoba/actions)

Mova-se com **WASD**, setas ou joystick. Segure **Shift** para caminhar. Selecione o boneco pelo modelo ou pelo marcador, aproxime-se e pressione **Espaço** ou **Atacar** no celular. **Esc** cancela a seleção. Após a derrota, **Reiniciar boneco** restaura a vida do alvo.

## Rodar no computador

Use Node.js 22.18+ e um navegador com WebGL 2.

```sh
npm ci
npm run dev
```

Abra o endereço exibido pelo Vite. Execute `npm test`, `npm run check` e `npm run build` para validar alterações.

A [documentação](docs/README.md) reúne controles, arquitetura e catálogo. O cenário e o boneco usam [dados versionados](docs/DATA_SCHEMAS.md). O [roadmap](ROADMAP.md) organiza as etapas e os critérios de aprovação.
