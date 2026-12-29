# Usar Specsfy com Laravel

`specsfy-specialist-laravel` acrescenta verificações próprias do Laravel ao
fluxo do Specsfy, enquanto a spec continua governando a mudança. O especialista
segue as convenções e a versão comprovadas pelo projeto.

Este guia trata de Laravel em PHP. Se você usa Go ou Rust, consulte o guia
do framework do seu projeto. [Laravel for Go](specialists/laravel-go.md) e
[Laravel for Rust](specialists/laravel-rust.md) têm especialistas próprios.

## Confirmar a detecção

O catálogo detecta Laravel por `artisan`, `composer.json` ou pela dependência
`laravel/framework`. Confirme a versão e as extensões em `composer.json` e
`composer.lock`. Uma API só deve orientar a implementação quando existir na
versão usada pela aplicação.

## Instalação

Na raiz do projeto, `--detected` instala o framework e o especialista quando o
catálogo reconhece Laravel:

```bash
specsfy install --project . --detected
```

Se quiser começar direto pelas specs, sem entrevista de MVP, rode
`specsfy project init --mvp skipped --project .` após a instalação inicial.
Preserve o fluxo e a fase quando o projeto já tiver trabalho em curso.

Para revisar a recomendação sem instalar arquivos, use `skills detect`. A saída
deve incluir `specsfy-specialist-laravel` quando `artisan` ou a dependência do
framework for encontrada:

```bash
specsfy skills detect --project .
```

Quando o nome já estiver confirmado, `npx skills add` instala somente o
especialista Laravel e registra os arquivos gerenciados:

```bash
npx skills add https://github.com/promovaweb/specsfy \
  --skill specsfy-specialist-laravel --agent claude-code --agent codex --agent antigravity-cli --agent opencode --copy --full-depth
```

Para adotar um pacote Laravel a partir de um repositório GitHub, use o modo de
pacotes do mesmo especialista, que já vem na instalação acima. Peça ao agente:

```text
Use a skill specsfy-specialist-laravel com https://github.com/organizacao/pacote.
Leia a documentação, confira se o pacote já está instalado e, com autorização,
instale-o e documente seu uso.
```

O especialista lê `composer.json`, `composer.lock`, `.specsfy/PACKAGES.md` e
as fichas atuais antes de executar Composer. Para cada dependência direta, ele
mantém uma ficha em `docs/packages/<vendor>-<nome>.md` e atualiza
`docs/packages/README.md` com versão, finalidade e links. Pacotes já instalados
são reaproveitados; dependências transitivas continuam relacionadas em
`.specsfy/PACKAGES.md`.

## Aplicar na spec

1. Capture ou promova a ideia pelo [primeiro projeto](getting-started.md).
2. Peça ao agente para usar a skill `specsfy-specialist-laravel` na fatia ativa.
3. Confirme a versão, extensões, convenções locais e o caminho da requisição.
4. Na definição e no plano, registre autorização e validação. Quando a mudança
   alcançar persistência ou execução assíncrona, inclua transações,
   idempotência, filas, falhas e uma tarefa `[CODE] [MIGRATION]` separada.
   Essa tarefa aponta para o arquivo em `database/migrations/` e inclui os
   comandos de aplicação e consulta do estado.
5. Derive testes para caminho feliz, autorização, validação, efeitos e falhas.
6. Antes de qualquer teste, crie `.env.testing` com `APP_ENV=testing` e um
   `DB_DATABASE` ou `DB_URL` explícito, diferente do destino usado pelo `.env`.
   Num projeto novo, estas quatro linhas bastam para rodar os testes que já vêm
   com o Laravel:

   ```dotenv
   APP_ENV=testing
   APP_KEY=
   DB_CONNECTION=sqlite
   DB_DATABASE=:memory:
   ```

   Depois, rode `php artisan key:generate --env=testing`. O comando preenche a
   linha `APP_KEY` do `.env.testing` e falha se ela não existir.
7. Implemente controllers finos e mantenha as regras de negócio na camada já
   adotada pelo
   projeto. Inspecione as consultas e o N+1 quando a quantidade de relações
   puder aumentar o tempo da resposta.
8. Confira o ambiente e o comando antes de executar os checks:

```bash
node .agents/skills/specsfy-setup/scripts/check_database_safety.mjs \
  --project . --command "php artisan test"
```

Somente a saída `SAFE` permite continuar, porque `PENDING` encerra a etapa até
a configuração ser corrigida. Já `IGNORED` descarta o comando sem solicitar
autorização
para forçá-lo.

Quando houver uma migration planejada e o banco de teste for persistente,
aplique-a no banco protegido e confirme o resultado antes de concluir a tarefa:

```bash
php artisan migrate --env=testing
php artisan migrate:status --env=testing
```

O registro da tarefa precisa conter o caminho exato da migration e a saída com
exit code zero dos dois comandos. Criar um model, alterar uma consulta ou fazer
os testes passarem não substitui essa conferência em bancos persistentes. Só
quando `.env.testing` usa SQLite em memória (`DB_CONNECTION=sqlite` e
`DB_DATABASE=:memory:`), onde processos separados perdem o banco, o validador
aceita um comando de teste com saída zero (`php artisan test`,
`vendor/bin/pest`, `vendor/bin/phpunit` ou `specsfy test`) como aplicação e
conferência, desde que um arquivo de teste listado em `files` da tarefa ou da
spec use `RefreshDatabase` ou `DatabaseMigrations`.

Em Laravel com Vite, confira `public/build/manifest.json`. Se estiver ausente,
rode `npm install` e `npm run build` na raiz do aplicativo antes do primeiro
teste. Sem o manifest, as páginas podem falhar antes de executar o comportamento
que você pretende testar.

Em Laravel com Pest, o CLI oferece:

```bash
specsfy test --project .
```

O CLI detecta `artisan` e `pestphp/pest`, chama `php artisan test` e preserva o
exit code, sem receber uma string arbitrária de shell. A verificação anterior
continua obrigatória antes desse comando.

Ao executar `specsfy mockup init`, rode `npm install` em seguida para instalar
os pacotes acrescentados ao `package.json`. Antes do Delivery Gate de uma
entrega com tela, mantenha o app em execução com `php artisan serve` e compare
o contrato usando `specsfy compare --route /boas-vindas --project .`, substituindo
a rota pela rota da sua spec. O [primeiro projeto](getting-started.md) mostra
a sequência com dois terminais e o endereço explícito do servidor.

## Primeiro projeto em Laravel

Este roteiro completa o [primeiro projeto](getting-started.md) com os
comandos do Laravel em PHP.

1. **Criar o projeto.** Use o instalador oficial (`laravel new`) com o
   starter kit de React, que traz Inertia, Vite e Tailwind.
2. **Declarar a stack.** O `artisan` basta para a detecção. Para declarar:

   ```bash
   specsfy project init --mvp skipped --backend laravel-php --frontend inertia-react --project .
   ```

3. **Separar o banco de teste.** Crie o `.env.testing` com estas linhas e gere
   a chave:

   ```dotenv
   APP_ENV=testing
   APP_KEY=
   DB_CONNECTION=sqlite
   DB_DATABASE=:memory:
   ```

   ```bash
   php artisan key:generate --env=testing
   npm install
   npm run build
   specsfy gate database --project .
   specsfy test --project .
   ```

4. **Montar o mockup.** As páginas ficam em `resources/js/pages/` e os
   componentes em `resources/js/components/`:

   ```bash
   specsfy mockup init --project .
   npm install
   ```

5. **Entregar.** Com o servidor no ar, compare a rota com o mockup aprovado
   antes do Delivery Gate:

   ```bash
   php artisan serve --host=127.0.0.1 --port=8000
   specsfy compare --route /boas-vindas --url http://127.0.0.1:8000 --project .
   ```

   A comparação sem diferenças de página Inertia, nomes e tipos das props é a
   condição para `Delivery Gate: Passed`.

## O que o especialista acrescenta

- contratos HTTP, Form Requests, policies, resources e bindings.
- Eloquent, eager loading, casts e transações conscientes.
- jobs idempotentes, tentativas, backoff e tratamento de falha.
- migrations compatíveis com volume, locks, rollback e deploy misto.
- verificação de queues, scheduler, cache, configuração e ambiente.
- leitura, instalação autorizada e documentação de pacotes Composer recebidos
  por URL GitHub.

## Resultado esperado

A spec continua sendo a fonte normativa, enquanto os testes e a implementação
consideram as falhas possíveis do Laravel observado no projeto e na versão
instalada.

## Limites

- não aplique a skill a PHP sem Laravel.
- não presuma APIs pela versão mais recente da documentação.
- não execute migration, deploy ou comando operacional fora da autorização
  registrada na tarefa e do ambiente de teste protegido.
- não execute teste sem `.env.testing` separado do banco de desenvolvimento.
- não use `migrate:fresh`, `migrate:refresh`, `migrate:reset`,
  `migrate:rollback` ou `db:wipe`.
- use `RefreshDatabase` e `DatabaseMigrations` somente com SQLite em memória
  (`DB_CONNECTION=sqlite` e `DB_DATABASE=:memory:` no `.env.testing`), como nos
  testes que já vêm com o Laravel. O Specsfy também lê o `phpunit.xml`, o
  terminal e a configuração em cache, e recusa se algum apontar para outro
  banco. Nos demais bancos, use `DatabaseTransactions` e factories.
- não confie apenas na validação ou autorização da interface.

Não use esse especialista para PHP sem Laravel nem para fixar uma versão que o
projeto não comprova. O código, `composer.json`, `composer.lock`, os testes e a
configuração local permanecem como evidência do estado da aplicação.
