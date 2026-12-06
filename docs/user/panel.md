# Painel web com `specsfy serve`

O painel mostra o projeto no navegador: specs, backlog, milestones, linha do
tempo, versões, folha de ponto, agentes, mockup, Storybook e servidores. Ele
vem dentro do binário `specsfy`; não há nada extra para instalar.

## Abrir o painel

Na raiz do projeto:

```bash
specsfy serve
```

O command imprime o endereço, que por padrão começa na porta 4310. Quando o
projeto tem `mockup/routes.json`, o mockup sobe junto (porta 4311); quando
tem `.storybook/`, o Storybook também (porta 4312). Porta ocupada leva à
próxima livre. Ctrl+C encerra o painel e o que ele abriu.

Outras formas úteis:

```bash
specsfy serve --open
specsfy serve --only panel --port 4400
specsfy serve status
specsfy serve stop
```

O painel não tem senha. Use-o na sua máquina, na rede local ou numa rede
privada como a tailnet.

## As telas

| Grupo | Tela | Para que serve |
| --- | --- | --- |
| Projeto | Visão geral | fase do projeto, progresso e próximo passo |
| Projeto | Specs | lista das specs; dentro de cada uma, tarefas, status e comentários |
| Projeto | Backlog | itens escolhidos para refinamento |
| Projeto | Milestones | marcos e as specs de cada um |
| Projeto | Linha do tempo | o que foi feito, o que está em andamento e o que vem pela frente |
| Projeto | Versões | changelog e versões lançadas ou planejadas |
| Trabalho | Arquivos | documentos do projeto, com comentários |
| Trabalho | Folha de ponto | tempo por dia, semana, spec, tarefa, agente ou papel |
| Trabalho | Agentes | qual agente executa cada papel |
| Interface | Mockup | o sistema com dados falsos e a barra de sugestões |
| Interface | Storybook | componentes, stories e aprovações |
| Operação | Servidores | painel, mockup, Storybook e aplicação, com portas e logs |

A tela atualiza sozinha quando um agente muda algo no projeto.

## Comparar o mockup com a aplicação

Na fase `backend`, o botão **Comparar com a aplicação** da tela Mockup
abre os dois frames lado a lado, com a rolagem sincronizada, e a lista
**Comparação por dado**: cada rota aparece como igual, diferente, pulada ou
com erro, e as rotas diferentes mostram as chaves que divergem (o que falta,
o que sobra e o tipo esperado contra o que veio). **Comparar agora** roda a
mesma conferência de `specsfy compare` e guarda o resultado em
`.specsfy/compare.json`. Clicar numa rota da lista abre essa rota nos dois
frames.

## Servidores pelo terminal

```bash
specsfy servers list
specsfy servers start storybook
specsfy servers logs storybook --lines 100
specsfy servers stop
```

O Specsfy só encerra o que ele mesmo abriu. Um programa que já ocupava a
porta continua intocado.

Veja também a [jornada mockup-first](v2-journey.md).
