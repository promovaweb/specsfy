# Arquitetura da Agenda Clara

A Agenda Clara é um SaaS de agendamento online para clínicas e salões pequenos (2 a 12 profissionais), construído em **Laravel**, **Inertia React** e **Tailwind 4**.

## Isolamento por clínica

Cada clínica (como a Clínica Sorriso) opera isolada pelo tenant `team_id`. Todas as consultas de equipe, clientes, serviços e agendamentos passam pelo middleware `EnsureTeamMembership` e pelas policies Laravel.

## Fluxo mockup-first

As telas nascem em `mockup/` com dados realistas de clínicas piloto e são validadas com Ana Silva, Marina Costa e Dra. Paula Nogueira antes de construir os controllers em Laravel.