# Definir o MVP com `specsfy-00-mvp`

Esta skill abre um projeto no fluxo `mockup-first`. Ela conversa com você
sobre a primeira versão do sistema, escreve o `MVP.md`, desenha o mapa de
telas e o mapa de entidades e transforma tudo em itens de backlog e specs em
rascunho, agrupados na milestone `M01`.

MVP quer dizer "produto mínimo viável": a menor versão do sistema que já
resolve o problema de quem vai usar.

## Quando usar

Use logo depois da `specsfy-setup` em um projeto novo, quando o projeto
estiver na fase `mvp`. O próprio setup encaminha para esta skill quando você
escolhe o fluxo `mockup-first`.

Ela tem três modos:

| Modo | Quando | O que acontece |
| --- | --- | --- |
| `conversa` | o sistema começa do zero | poucas perguntas sobre problema, público, produto, modelo e tecnologia; o resto vira padrão adotado |
| `codigo` | o sistema já tem código | a skill lê rotas, modelos, migrations, páginas e testes e preenche o `MVP.md` com o que já existe |
| `dispensa` | você não quer a etapa agora | o projeto segue direto para a especificação |

Para planejar marcos depois do MVP, use
[`specsfy-milestones`](specsfy-milestones.md). Para refinar um item já
importado, use [`specsfy-02-backlog`](specsfy-02-backlog.md).

## Como descrever a tarefa

```text
Use a skill specsfy-00-mvp. Quero um sistema de agenda para clínicas
pequenas, começando do zero.
```

Em um sistema que já existe:

```text
Use a skill specsfy-00-mvp para montar o MVP a partir do código atual.
```

## Exemplo passo a passo

1. A skill confere a fase com `specsfy project show`.
2. Pergunta se o sistema começa do zero ou já tem código, e se você quer a
   conversa agora. Uma pergunta por vez, com opções numeradas.
3. No modo `conversa`, pergunta só o que muda a aplicação: quem usa, as
   regras próprias do seu negócio, o que entra na primeira versão e o que
   já existe. Coisas comuns, como entrar com e-mail e senha ou ter busca nas
   listagens, ela adota sozinha e registra na seção `Padrões adotados`, com
   o motivo.
4. Mostra a lista de padrões adotados e pergunta se você quer trocar algum.
5. Numera cada funcionalidade (`MVP-001`, `MVP-002`...) e dá a cada uma um
   título curto em negrito, que vira o nome da spec:

   ```text
   - MVP-003 **Cadastro de clientes**: a recepção cadastra um cliente com
     nome, telefone e e-mail e o encontra depois pela busca.
   ```

   Depois monta o mapa de telas e o mapa de entidades:

   ```text
   | Tela | Rota | Papel | Funcionalidades | Variações |
   | Lista de clientes | /customers | recepção | MVP-003 | padrão, vazia, muitos, erro |
   ```

6. Importa tudo com `specsfy milestones import-mvp`: um item de backlog e
   uma spec em rascunho para cada funcionalidade `parcial` ou
   `planejada`, na milestone `M01`. O que já existe (`existente`) fica só
   listado na `M01`, e o que é decisão de negócio (`[negócio]`) fica só no
   `MVP.md`. No `mockup-first`, cada spec já nasce com as telas, as
   entidades e as fases de interface e de servidor separadas. A pasta da
   spec recebe o título curto (`specs/draft/0003-cadastro-de-clientes/`),
   sem o número `MVP-003`, que fica registrado no backlog e no
   `spec.json`. Sem título curto, o nome fica com no máximo cinco palavras
   da frase. Para encurtar o nome de uma spec importada antes, use
   `specsfy specs rename <spec> <nome>`.
7. Confere os vínculos com `specsfy trace map --check` e passa o projeto
   para a fase `specification` com `specsfy project phase specification`.

O tempo da conversa fica registrado com `specsfy time start --scope mvp` e
`specsfy time stop --scope mvp`, e aparece na
[folha de ponto](../timesheet.md).

## O que esperar

- um `MVP.md` completo na raiz do projeto.
- cada funcionalidade com um número `MVP-NNN`, que liga o MVP ao backlog, à
  spec, ao changelog e à linha do tempo.
- mapa de telas e mapa de entidades no próprio `MVP.md`.
- a milestone `M01` com backlog e specs em rascunho, sem spec para o que
  já existe.
- o projeto na fase `specification`.

## Erros comuns

- responder cada detalhe técnico: a skill já escolhe os padrões comuns, e
  você troca depois o que quiser.
- juntar duas funcionalidades numa frase só ("cadastra e também envia"):
  cada funcionalidade deve caber em uma spec.
- esperar código ou telas desta etapa: ela termina na importação.
- pedir `--force` para pular de fase sem as condições.

## Próximo passo

Refine a primeira spec da `M01` com
[`specsfy-02-backlog`](specsfy-02-backlog.md) e siga a
[jornada mockup-first](../v2-journey.md).
