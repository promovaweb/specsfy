# Idiomas no Specsfy 2.0

O Specsfy 2.0 é bilíngue em **português do Brasil (`pt-BR`)** e **inglês (`en`)**. Você escolhe o idioma em que opera o CLI, a TUI, o painel web e os documentos gerados pelo projeto, de forma totalmente independente dos idiomas que o seu produto final oferece aos usuários.

## Idioma do binário (CLI e TUI)

Ao executar qualquer comando no terminal ou abrir a TUI, o Specsfy decide o idioma seguindo esta ordem de prioridade:

1. opção global `--lang <pt-BR|en>` passada no comando;
2. variável de ambiente `SPECSFY_LANG`;
3. campo `language` configurado em `.specsfy/project.json`;
4. idioma do sistema operacional (`LC_ALL`, `LC_MESSAGES` ou `LANG`);
5. padrão `en`.

Exemplos no terminal:

```bash
specsfy doctor --lang pt-BR
specsfy doctor --lang en
SPECSFY_LANG=pt-BR specsfy
```

## Idioma do painel web

No canto superior do painel (`specsfy serve`), o seletor de idioma permite alternar entre **Português (BR)** e **English** a qualquer momento. A escolha fica salva no navegador e, quando não há preferência local salva, o painel adota o idioma configurado em `.specsfy/project.json`.

## Idioma do projeto

Cada projeto guarda seu idioma de trabalho em `.specsfy/project.json` no campo `language` (`pt-BR` ou `en`). Para consultar ou alterar:

```bash
specsfy project language
specsfy project language pt-BR
specsfy project language en
```

Esse idioma define:

- em qual língua os agentes do kit respondem no chat, nos achados e nas propostas;
- os títulos das seções geradas em `spec.md`, `MVP.md`, `BRAND.md` e relatórios;
- a saída das skills do Specsfy durante toda a jornada.

## Como as skills funcionam nos dois idiomas

As skills novas e os perfis dos agentes do Specsfy 2.0 são escritos em inglês internamente, mas produzem toda a saída no idioma definido em `.specsfy/project.json`.

Os documentos estruturados (`spec.md` e `MVP.md`) usam marcadores estáveis em inglês no Markdown (como `<!-- specsfy:section:rules -->` e `<!-- specsfy:mvp:problem -->`). Como o Specsfy lê o marcador e nunca o título traduzido, você pode gerar títulos em português ou em inglês sem quebrar a leitura nem os gates.

## Idiomas do produto (à parte)

O idioma em que a sua equipe usa o Specsfy não precisa ser o mesmo idioma do aplicativo que vocês estão construindo. Por exemplo, uma equipe pode usar o Specsfy em `pt-BR` para desenvolver um SaaS publicado em inglês e espanhol.

Para registrar os idiomas do produto final separadamente em `.specsfy/project.json` (`productLanguages`):

```bash
specsfy project product-languages
specsfy project product-languages pt-BR,en,es
specsfy project product-languages none
```

Usar `none` ou `-` limpa a lista quando o produto não tiver idiomas adicionais declarados.
