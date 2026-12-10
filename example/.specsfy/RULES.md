# Regras do sistema

Estas regras complementam as instruções dos agentes sem substituir specs ou
critérios de aceite. Modelo inicial sugerido para **Laravel**.

Para Laravel, descreva módulos de domínio, fronteiras HTTP/console e use `database/migrations` como primeira evidência do mapa de dados.

## Arquitetura

- Toda clínica é isolada pelo tenant team_id; consultas de agenda, serviços e clientes nunca cruzam clínicas.

- No fluxo mockup-first, o contrato de página e props Inertia é aprovado no mockup antes de implementar o controller Laravel.

## Código e qualidade

- Toda validação HTTP vive em FormRequest dedicado com mensagens em pt-BR; nunca confiar só na validação do navegador.

## Testes

- Todo endpoint público ou autenticado possui teste Pest focal com marcador SPECSFY: ligado aos cenários AC da spec.

## Segurança e privacidade

- Links públicos de cancelamento usam token aleatório de 64 caracteres e não expõem dados de outros pacientes.

## Operação

- Jobs de lembrete por WhatsApp devem ser idempotentes por agendamento e janela (24h/2h) para evitar envios duplicados.

## Regras específicas do projeto

- Agendamentos na Agenda Clara têm hold temporário de 10 minutos, zero sobreposição por profissional e cancelamento até 2 horas antes.
