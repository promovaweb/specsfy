# Protocolo HTTP do Inertia

O Inertia funciona sobre HTTP comum, trocando documentos HTML completos apenas
na primeira visita e objetos de página JSON nas visitas seguintes. Entender o
protocolo evita bugs em redirecionamentos, cache de navegador, deploy com
assets novos e configuração do mockup.

## 1. Primeira visita (documento HTML)

Quando o navegador acessa `/customers` diretamente (ou recarrega com F5), a
requisição não envia o cabeçalho `X-Inertia`. O servidor devolve:

- Status `200 OK` com `Content-Type: text/html; charset=utf-8`.
- Um elemento raiz (por padrão `<div id="app" data-page="...">`) contendo o
  objeto de página serializado em JSON com escape HTML.
- As tags de script e CSS compilados pelo Vite.

O cliente Inertia lê `data-page`, hidrata o componente React correspondente e
assume o histórico via `history.pushState`.

## 2. Visitas subsequentes (XHR com `X-Inertia`)

Ao clicar em `<Link>` ou chamar `router.visit`, o cliente envia uma requisição
XHR/fetch com os cabeçalhos:

| Cabeçalho de requisição | Papel |
| --- | --- |
| `X-Inertia: true` | Identifica a requisição como visita Inertia |
| `X-Inertia-Version: <hash>` | Versão dos assets carregados atualmente no navegador |
| `Accept: text/html, application/xhtml+xml` | Mantém compatibilidade com proxies e negociação |
| `X-Requested-With: XMLHttpRequest` | Sinaliza chamada assíncrona |

O servidor responde com status `200 OK` e:

| Cabeçalho de resposta | Papel |
| --- | --- |
| `X-Inertia: true` | Confirma resposta do protocolo |
| `Content-Type: application/json` | Corpo JSON do objeto de página |
| `Vary: X-Inertia` | Impede que navegador ou CDN sirva JSON em uma visita HTML normal (e vice-versa) |

Estrutura mínima do objeto de página (tanto no `data-page` quanto no JSON):

```json
{
  "component": "Customers/Index",
  "props": {
    "errors": {},
    "auth": { "user": { "id": "usr_01", "name": "Marina Silva" } },
    "customers": []
  },
  "url": "/customers",
  "version": "20261206-1"
}
```

### Por que `Vary: X-Inertia` é obrigatório

Sem `Vary: X-Inertia`, o botão Voltar do navegador pode exibir JSON cru na tela
ao retornar de uma página externa, porque o cache HTTP reutiliza a resposta XHR
para uma requisição de documento HTML.

## 3. Versionamento de assets e `409 Conflict`

Após um deploy, os arquivos JS e CSS recebem novos hashes. Se o cliente ainda
está aberto com `X-Inertia-Version: old-hash` e faz uma visita `GET` para um
servidor que espera `new-hash`:

1. O servidor detecta a divergência de versão em uma requisição `GET` com
   `X-Inertia: true`.
2. O servidor responde status `409 Conflict` com o cabeçalho
   `X-Inertia-Location: <url-completa>`.
3. O cliente Inertia recebe o `409`, executa `window.location.href = location`
   e realiza uma recarga completa de página, baixando o bundle atualizado.
4. O servidor preserva eventuais mensagens `flash` da sessão durante esse ciclo
   para não perder notificações.

Nunca devolva `409` em mutações (`POST`, `PUT`, `PATCH`, `DELETE`) para não
descartar o corpo enviado pelo usuário.

## 4. Redirecionamentos após mutações (`303 See Other`)

Após processar `POST`, `PUT`, `PATCH` ou `DELETE`, o servidor sempre redireciona
para uma rota `GET` (padrão Post/Redirect/Get):

| Método da requisição | Status de redirecionamento | Motivo |
| --- | --- | --- |
| `POST` | `303 See Other` (ou `302` convertido) | Garante que o destino seja solicitado com `GET` |
| `PUT`, `PATCH`, `DELETE` | `303 See Other` obrigatório | Com `302`, o navegador repete `PUT`/`PATCH`/`DELETE` na URL de destino, gerando `405 Method Not Allowed` ou mutação indevida |

Quando o redirecionamento aponta para fora da aplicação Inertia (por exemplo,
checkout externo ou provedor OAuth), o servidor responde `409 Conflict` com
`X-Inertia-Location: https://destino-externo/...` para forçar navegação fora do
XHR e evitar erros de CORS.

## 5. Erros de validação

Em falha de validação num envio `useForm`:

1. O servidor redireciona (`303`) de volta para a página do formulário.
2. O servidor envia as mensagens em `props.errors` (chave igual ao nome do
   campo). Quando há múltiplos formulários na mesma tela, usa-se `errorBag`
   (`props.errors.<bag>.<campo>`).
3. O cliente detecta `errors` não vazio, preserva o estado digitado no
   formulário e dispara o callback `onError`.

## Fontes oficiais

- [The Protocol](https://inertiajs.com/the-protocol)
- [Asset Versioning](https://inertiajs.com/asset-versioning)
- [Redirects](https://inertiajs.com/redirects)
- [Validation](https://inertiajs.com/validation)
