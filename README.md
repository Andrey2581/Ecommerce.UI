# Ecommerce.UI
Ecommerce Ui

Sistema de gestão do e-commerce (não é a loja), em Angular com Angular Material.

## Como rodar

Requisitos: Node 26 e as duas APIs no ar, cada uma conforme o próprio README:

- [Authentication.API](https://github.com/Andrey2581/Authentication.API) em https://localhost:7060 (perfil `https`)
- [Products.API](https://github.com/Andrey2581/Products.API) em http://localhost:5256 (perfil `http`)

1. Instale as dependências: `npm install`
2. Rode: `npm start` e abra http://localhost:4200

Testes: `npm test`

## Estrutura

```
src/
  environments/     configuração por ambiente (nunca coloque segredos: tudo vai para o navegador)
  app/
    core/           o que existe uma vez só: layout, menu, sessão, textos gerais
    features/       uma pasta por funcionalidade
      categories/   views, services, models e locale (textos)
    shared/         o que várias funcionalidades usam: estilos, utilitários
```

O serviço de login fica em `core/auth`, e não em `features/login`, porque as rotas e todas as requisições dependem dele.

Para criar uma funcionalidade: crie a pasta em `features`, a rota em `app.routes.ts`, o item em `core/layout/menu.ts` e, se usar um endereço novo da API, a entrada em `proxy.conf.json`.

## Ambientes

| Ambiente | Comando |
| --- | --- |
| Desenvolvimento | `npm start` |
| Homologação | `npm run build -- --configuration staging` |
| Produção | `npm run build` |

Fora de produção, o nome do ambiente aparece no topo da tela.

A UI chama as APIs em `/api`, no mesmo endereço em que está publicada, porque o cookie de sessão só vale para `/api/auth`. Em desenvolvimento, quem encaminha é o `proxy.conf.json`; em homologação e produção, será preciso um proxy reverso com as mesmas rotas.
