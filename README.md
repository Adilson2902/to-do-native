# Tarefas no celular

**React Native · TypeScript · Styled Components**

Aplicativo de estudo com componentes separados para entrada, item e lista vazia. A tela principal coordena as mudanças de estado das tarefas.

## Por onde começar

- [src/App.tsx](./src/App.tsx)
- [src/Components/InputAdd/index.tsx](./src/Components/InputAdd/index.tsx)
- [src/Components/ItemList/index.tsx](./src/Components/ItemList/index.tsx)
- [src/Components/EmptyList/index.tsx](./src/Components/EmptyList/index.tsx)

## Execução local

```bash
yarn install
yarn start
# Em outro terminal, com o emulador pronto
yarn android
```

## Como conferir

Com o SDK Android configurado, adicione duas tarefas e confira a transição da tela vazia para a lista. Remova os itens e confira o estado inicial. Para consultar o teste de montagem, execute `yarn test`.
