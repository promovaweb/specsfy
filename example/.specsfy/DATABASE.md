# Banco de dados

Mapa de persistência do sistema. Modelo inicial sugerido para **Laravel**.

Para Laravel, descreva módulos de domínio, fronteiras HTTP/console e use `database/migrations` como primeira evidência do mapa de dados.

## Fontes de dados

<!-- specsfy:database:start -->
| Fonte | Tecnologia/forma | Evidência |
| --- | --- | --- |
| Principal | SQLite | `.env.example` (`DB_CONNECTION`) |
| Estrutura | Schema/migration | `database/migrations/2025_08_14_170933_add_two_factor_columns_to_users_table.php` |
| Estrutura | Schema/migration | `database/migrations/2024_01_01_000000_create_passkeys_table.php` |
| Estrutura | Schema/migration | `database/migrations/0001_01_01_000001_create_cache_table.php` |
| Estrutura | Schema/migration | `database/migrations/2026_01_27_000002_add_current_team_id_to_users_table.php` |
| Estrutura | Schema/migration | `database/migrations/2026_12_06_132110_create_customers_table.php` |
| Estrutura | Schema/migration | `database/migrations/2026_01_27_000001_create_teams_table.php` |
| Estrutura | Schema/migration | `database/migrations/0001_01_01_000002_create_jobs_table.php` |
| Estrutura | Schema/migration | `database/migrations/0001_01_01_000000_create_users_table.php` |

## Estruturas detectadas

| Estrutura | Tipo | Campos | Relações | Fonte |
| --- | --- | --- | --- | --- |
| users | Tabela | two_factor_secret:text, two_factor_recovery_codes:text, two_factor_confirmed_at:timestamp | Não detectadas | `database/migrations/2025_08_14_170933_add_two_factor_columns_to_users_table.php` |
| passkeys | Tabela | id:id, user_id:foreignId, name:string, credential_id:string, credential:json, last_used_at:timestamp, user_id:index | user_id | `database/migrations/2024_01_01_000000_create_passkeys_table.php` |
| cache | Tabela | key:string, value:mediumText, expiration:bigInteger, owner:string | Não detectadas | `database/migrations/0001_01_01_000001_create_cache_table.php` |
| cache_locks | Tabela | key:string, value:mediumText, expiration:bigInteger, owner:string | Não detectadas | `database/migrations/0001_01_01_000001_create_cache_table.php` |
| users | Tabela | current_team_id:foreignId, current_team_id:dropConstrainedForeignId | current_team_id | `database/migrations/2026_01_27_000002_add_current_team_id_to_users_table.php` |
| customers | Tabela | id:id, name:string, email:string, company:string, status:string | Não detectadas | `database/migrations/2026_12_06_132110_create_customers_table.php` |
| teams | Tabela | id:id, name:string, slug:string, is_personal:boolean, team_id:foreignId, user_id:foreignId, role:string, code:string, email:string, invited_by:foreignId, expires_at:timestamp, accepted_at:timestamp | team_id, user_id, invited_by | `database/migrations/2026_01_27_000001_create_teams_table.php` |
| team_members | Tabela | id:id, name:string, slug:string, is_personal:boolean, team_id:foreignId, user_id:foreignId, role:string, code:string, email:string, invited_by:foreignId, expires_at:timestamp, accepted_at:timestamp | team_id, user_id, invited_by | `database/migrations/2026_01_27_000001_create_teams_table.php` |
| team_invitations | Tabela | id:id, name:string, slug:string, is_personal:boolean, team_id:foreignId, user_id:foreignId, role:string, code:string, email:string, invited_by:foreignId, expires_at:timestamp, accepted_at:timestamp | team_id, user_id, invited_by | `database/migrations/2026_01_27_000001_create_teams_table.php` |
| jobs | Tabela | id:id, queue:string, payload:longText, attempts:unsignedSmallInteger, reserved_at:unsignedInteger, available_at:unsignedInteger, created_at:unsignedInteger, id:string, name:string, total_jobs:integer, pending_jobs:integer, failed_jobs:integer, failed_job_ids:longText, options:mediumText, cancelled_at:integer, created_at:integer, finished_at:integer, uuid:string, connection:string, exception:longText, failed_at:timestamp | Não detectadas | `database/migrations/0001_01_01_000002_create_jobs_table.php` |
| job_batches | Tabela | id:id, queue:string, payload:longText, attempts:unsignedSmallInteger, reserved_at:unsignedInteger, available_at:unsignedInteger, created_at:unsignedInteger, id:string, name:string, total_jobs:integer, pending_jobs:integer, failed_jobs:integer, failed_job_ids:longText, options:mediumText, cancelled_at:integer, created_at:integer, finished_at:integer, uuid:string, connection:string, exception:longText, failed_at:timestamp | Não detectadas | `database/migrations/0001_01_01_000002_create_jobs_table.php` |
| failed_jobs | Tabela | id:id, queue:string, payload:longText, attempts:unsignedSmallInteger, reserved_at:unsignedInteger, available_at:unsignedInteger, created_at:unsignedInteger, id:string, name:string, total_jobs:integer, pending_jobs:integer, failed_jobs:integer, failed_job_ids:longText, options:mediumText, cancelled_at:integer, created_at:integer, finished_at:integer, uuid:string, connection:string, exception:longText, failed_at:timestamp | Não detectadas | `database/migrations/0001_01_01_000002_create_jobs_table.php` |
| users | Tabela | id:id, name:string, email:string, email_verified_at:timestamp, password:string, token:string, created_at:timestamp, id:string, user_id:foreignId, ip_address:string, user_agent:text, payload:longText, last_activity:integer | user_id | `database/migrations/0001_01_01_000000_create_users_table.php` |
| password_reset_tokens | Tabela | id:id, name:string, email:string, email_verified_at:timestamp, password:string, token:string, created_at:timestamp, id:string, user_id:foreignId, ip_address:string, user_agent:text, payload:longText, last_activity:integer | user_id | `database/migrations/0001_01_01_000000_create_users_table.php` |
| sessions | Tabela | id:id, name:string, email:string, email_verified_at:timestamp, password:string, token:string, created_at:timestamp, id:string, user_id:foreignId, ip_address:string, user_agent:text, payload:longText, last_activity:integer | user_id | `database/migrations/0001_01_01_000000_create_users_table.php` |
<!-- specsfy:database:end -->

## Decisões, ownership e retenção

Registre finalidade, ownership, classificação, retenção, constraints e decisões
que não estejam explícitas nos schemas.

<!-- specsfy:conversation-data:start -->
## Informações a guardar confirmadas

| Informação | Para que serve | O que guardar | Formato sugerido | Ligações | Quem usa | Quando muda ou sai | Fontes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Agendamento | Registrar consultas e procedimentos marcados pela recepção ou pelo link público da clínica. | clínica, serviço, profissional, cliente, início, fim, status (holding/confirmed/cancelled/expired), expiração do hold e token de cancelamento | Tabela appointments com índice composto (team_id, professional_id, starts_at) e token único de 64 caracteres | Team (clínica), Service, User (profissional) e Customer | Dona da clínica, recepção, profissional na própria agenda e cliente via link assinado | Criado em holding (10 min), confirmado pelo cliente, cancelável até 2h antes; histórico mantido por 24 meses | MVP.md, spec 0011-agendamento-online-clinica |
| Cliente da clínica | Centralizar cadastro de pacientes e clientes atendidos pela clínica sem depender de planilhas. | nome, e-mail, WhatsApp/empresa e situação (active/inactive) | Tabela customers com e-mail único e status indexado | Appointments e exportação CSV | Usuários autenticados da clínica (owner, reception, professional) | Criado na recepção, importado de planilha ou gerado no agendamento público; editável e removível com confirmação | MVP.md, spec 0007-cadastro-clientes |
<!-- specsfy:conversation-data:end -->
