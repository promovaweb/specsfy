# Determinismo com `@faker-js/faker`

Um mockup que muda de texto a cada F5 dificulta revisão de interface, gera
falsos positivos em sugestões visuais e impede reproduzir bugs de truncamento.
Todo dado gerado em `mockup/` deve ser 100% determinista.

## 1. Instância isolada em vez do singleton global

Nunca dependa do singleton `import { faker } from '@faker-js/faker'` sem isolar
a instância: se duas rotas compartilham o mesmo objeto `faker`, a ordem em que
o usuário navega altera a sequência interna do gerador.

Crie uma função auxiliar que devolve uma instância nova, já semeada e com data
de referência fixa:

```ts
import { Faker, en, pt_BR } from '@faker-js/faker';

export const DEFAULT_SEED = 20261206;
export const DEFAULT_REF_DATE = '2026-12-06T12:00:00.000Z';

export function createFaker(seed: number, offset = 0): Faker {
  const instance = new Faker({ locale: [pt_BR, en] });
  instance.seed(seed + offset);
  instance.setDefaultRefDate(DEFAULT_REF_DATE);
  return instance;
}
```

### Por que usar `locale: [pt_BR, en]` (ou `[en]` conforme o idioma do produto)

Passar um array de fallback (`[pt_BR, en]`) evita erro quando algum módulo do
Faker não possui tradução específica no locale primário. Escolha o locale de
acordo com o público definido na spec do projeto.

## 2. Subsementes por recurso

Derive um deslocamento fixo (`offset`) por módulo de recurso:

| Módulo | Offset sugerido | Efeito |
| --- | --- | --- |
| `mockup/shared.ts` | `10` | Usuário logado e equipe não mudam quando novos recursos entram |
| `mockup/data/customers.ts` | `100` | Lista de clientes permanece estável mesmo após criar `invoices.ts` |
| `mockup/data/invoices.ts` | `200` | Faturas geradas de forma independente, referenciando os IDs estáveis de `customers` |

## 3. Data de referência fixa (`setDefaultRefDate`)

Métodos como `faker.date.past()`, `faker.date.recent()` e `faker.date.soon()`
usam a data atual do sistema operacional por padrão. Sem `setDefaultRefDate`, o
mesmo código gera datas diferentes no dia seguinte. Fixar uma string ISO UTC
(ex.: `'2026-12-06T12:00:00.000Z'`) garante o mesmo timestamp em qualquer fuso
horário e em qualquer data de execução.

## 4. Fontes proibidas em `mockup/`

| Chamada proibida | Substituto determinista |
| --- | --- |
| `Math.random()` | `faker.number.int(...)`, `faker.helpers.arrayElement(...)` |
| `Date.now()` / `new Date()` | `faker.date.recent({ days: 30 }).toISOString()` com `setDefaultRefDate` |
| `crypto.randomUUID()` | IDs legíveis estáveis (`cus_01`, `cus_02`) ou `faker.string.uuid()` da instância semeada |
| E-mails com domínios reais (`@gmail.com`) | `faker.internet.email({ provider: 'example.com' })` |

## 5. IDs previsíveis para URLs e testes

Para rotas como `/customers/:id`, prefira IDs curtos e previsíveis derivados do
índice determinista (`cus_01`, `cus_02`, ...) em vez de UUIDs opacos. Assim a
pessoa revisando o mockup, a spec e os testes podem abrir `/customers/cus_01`
diretamente e conferir o mesmo registro sem adivinhar hash.

## Fontes oficiais

- [Faker.js Reproducible Results](https://fakerjs.dev/guide/usage.html#reproducible-results)
- [Faker.js Localization](https://fakerjs.dev/guide/localization.html)
- [Faker.js `setDefaultRefDate`](https://fakerjs.dev/api/faker.html#setdefaultrefdate)
- [RFC 2606 - Reserved Top Level DNS Names (`.example`)](https://datatracker.ietf.org/doc/html/rfc2606)
