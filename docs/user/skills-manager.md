# Gerenciador de skills

O gerenciador mostra e administra as skills do projeto pelo painel, pelo CLI e
pelo MCP, no mesmo formato do `npx skills`. Quem grava o `skills-lock.json` é
sempre o próprio `npx skills`: o Specsfy lê o registro, mostra o estado de
cada skill e chama o `npx skills` com a sua confirmação.

## Sumário

- [Onde fica](#onde-fica)
- [Ver as skills instaladas](#ver-as-skills-instaladas)
- [Instalar as skills do Specsfy](#instalar-as-skills-do-specsfy)
- [Adicionar de outra origem](#adicionar-de-outra-origem)
- [Atualizar, remover e restaurar](#atualizar-remover-e-restaurar)
- [Cuidados](#cuidados)

## Onde fica

| Superfície | Como abrir |
| --- | --- |
| Painel | `specsfy serve` e a área **Skills**, perto de Agentes (rota `/skills`) |
| CLI | `specsfy skills list`, `show`, `available`, `add`, `remove`, `update` e `restore`, com `--json` |
| MCP | as tools de leitura são livres; as de escrita aparecem marcadas como escrita |

O escopo padrão é o do projeto. As skills globais (`~/.agents/`) aparecem só
para leitura.

## Ver as skills instaladas

```bash
specsfy skills list --project .
specsfy skills show specsfy-03-specify --project .
```

Cada skill mostra nome, descrição, origem, os agentes que a enxergam
(`.agents/`, `.claude/`, `.codex/` e links) e o estado:

| Estado | O que significa |
| --- | --- |
| em dia | a pasta corresponde ao registro do lock |
| alterada localmente | alguém mudou arquivos da skill depois da instalação |
| sem registro | a pasta existe, mas o lock não a registra |
| registro sem arquivo | o lock cita a skill, mas a pasta sumiu |

O estado vem de uma conferência real dos arquivos. Quando o Specsfy não
consegue reproduzir a conta do `npx skills`, ele diz qual sinal usou.

## Instalar as skills do Specsfy

```bash
specsfy skills available --project .
specsfy skills add specsfy-specialist-rails --project .
```

`available` lista as skills do framework e os especialistas do catálogo por
categoria, com os recomendados para a stack do projeto primeiro. Você instala
uma, várias ou todas as recomendadas; as dependências (`requires`) entram
junto.

## Adicionar de outra origem

A origem pode ser `owner/repo`, uma URL do GitHub ou uma pasta local. O
gerenciador lista as skills da origem e mostra o `SKILL.md` antes de
instalar. Você escolhe as skills e os agentes e confirma. Nada é baixado sem
uma ação sua.

## Atualizar, remover e restaurar

```bash
specsfy skills update --project .
specsfy skills remove <skill> --project .
specsfy skills restore --project .
```

`remove` pede confirmação. `restore` reinstala o que o lock registra. Uma
operação longa roda em segundo plano, uma por vez por projeto, com progresso
e erro legível no painel.

## Cuidados

- Origem que começa com `-`, tem caracteres de controle ou `..` é recusada.
- O preview do `SKILL.md` não executa HTML.
- Na raiz do repositório oficial do framework, a instalação é recusada.
- Para os especialistas de cada stack, veja [Especialistas](specialists.md).
