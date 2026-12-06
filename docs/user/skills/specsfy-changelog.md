# Manter o changelog com `specsfy-changelog`

Esta skill registra o que mudou no seu sistema e fecha as versões. Ela
escreve no `CHANGELOG.md` da raiz do projeto, que as pessoas leem, e no
`.specsfy/changelog.json`, que o painel mostra. Os dois mudam juntos.

Changelog é a lista das mudanças de cada versão, escrita para quem usa o
sistema.

## Quando usar

A skill [`specsfy-06-implement`](specsfy-06-implement.md) chama esta skill
sozinha no fim de cada entrega. Use também quando quiser fechar uma versão,
ver o que entra nela, marcar uma versão futura ou quando o changelog estiver
fora de sincronia.

Ela tem três modos:

| Modo | O que faz |
| --- | --- |
| `registrar` | escreve no bloco `Não lançado` os itens de uma spec entregue |
| `lancar` | mostra o que está acumulado, confere a versão sugerida e fecha a versão |
| `conferir` | acusa diferença entre os dois arquivos e importa um `CHANGELOG.md` que já existia |

O Specsfy cria a tag Git local quando você pede, mas não faz push, não
publica pacote e não faz deploy.

## Como descrever a tarefa

```text
Use a skill specsfy-changelog para fechar a próxima versão.
```

Para um projeto que já tinha changelog:

```text
Use a skill specsfy-changelog para importar o CHANGELOG.md atual.
```

## Exemplo passo a passo

1. A spec 0003 passa no gate de entrega.
2. No modo `registrar`, a skill lê os critérios de aceite entregues e grava
   um item por mudança percebida, em linguagem de quem usa o sistema:

   ```bash
   specsfy changelog add --type added \
     --text "Lista de clientes com busca por nome, telefone ou e-mail." \
     --spec 0003
   ```

3. Mais tarde, você pede para fechar a versão. No modo `lancar`, a skill
   roda `specsfy release plan`, que sugere a versão pelo SemVer: `added`
   pede minor, `removed` ou mudança incompatível pede major, o resto pede
   patch.
4. Ela lê os itens com você e pergunta se quer um resumo e a tag local.
5. Fecha com:

   ```bash
   specsfy release cut 0.3.0 --summary "Agenda funcionando de ponta a ponta." --tag
   ```

   O command grava a data, a versão no arquivo de versão do projeto
   (`composer.json`, `package.json`, `Cargo.toml` ou `VERSION`) e a versão
   no `spec.json` de cada spec que entrou.

## O que esperar

- itens que dizem o que a pessoa passa a ter, sem número de tarefa nem nome
  de arquivo.
- `CHANGELOG.md` e `.specsfy/changelog.json` sempre iguais.
- cada item ligado à spec, à milestone e à funcionalidade do MVP.
- versão futura sem data inventada: só com o dia que você definir em
  `specsfy release target`.

## Erros comuns

- escrever o nome da tarefa como item ("T003 Página customers/index").
- editar à mão o texto entre os marcadores do `CHANGELOG.md`: ele é
  regravado. Texto fora dos marcadores é seu.
- tentar mudar item de versão já lançada: correção entra como item novo.
- esperar push ou publicação: esses passos ficam com você.

## Próximo passo

Veja as versões e a linha do tempo no painel, nas telas Versões e Linha do
tempo, explicadas em [Versões e linha do tempo](../releases.md).
