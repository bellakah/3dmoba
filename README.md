# Destruição Arcana

Destruição Arcana é um RPG idle 3D de fantasia para navegador. Na v0.0.1, explore a Vila da Aurora com Kael e extraia cobre de um veio próximo à praça. Cada ciclo completo rende minério e experiência de mineração.

- [Jogar no navegador](https://bellakah.github.io/3dmoba/)
- [Repositório](https://github.com/bellakah/3dmoba)
- [Histórico de publicação](https://github.com/bellakah/3dmoba/actions)

Mova-se com **WASD**, as **setas** ou o **joystick virtual**. Selecione **Veio de cobre** no cenário ou **Minerar cobre** no painel quando estiver ao alcance. Kael se aproxima, equipa a picareta e minera. Use **Interromper** ou um comando de movimento para parar. Cobre e XP são recuperados no mesmo navegador.

Para treinar combate, selecione o **Boneco de treino** e escolha **Atacar automaticamente**. Use **Interromper ataque** para parar e **Reiniciar boneco** para repetir após a derrota.

## Rodar no computador

Use Node.js 22.18+ e um navegador com WebGL 2.

```sh
npm ci
npm run dev
```

Abra o endereço exibido pelo Vite. Execute `npm test`, `npm run check` e `npm run build` para validar alterações.

A [documentação](docs/README.md) reúne controles, arquitetura e catálogo. A vila e a mineração usam [dados versionados](docs/DATA_SCHEMAS.md). O [roadmap](ROADMAP.md) organiza as etapas e os critérios de aprovação.
