<!-- specsfy:blueprint:start -->
# Blueprint do sistema

Cada parte do sistema é um módulo: os de **produto** seguem o que a pessoa usa e os de **plataforma** são peças compartilhadas. Este arquivo e os `MODULE.md` são gerados do JSON pelo `specsfy blueprint`; escreva fora dos marcadores.

```mermaid
flowchart TB
  %% Legenda: módulos do sistema e quem depende de quem
  subgraph produto["Produto"]
    n_agendamentos["Agendamentos"]
    n_clientes["Clientes"]
    n_servicos["Serviços"]
    n_equipes["Equipes"]
    n_diretorio["Diretório"]
    n_painel["Painel da clínica"]
  end
  subgraph plataforma["Plataforma"]
    n_contas["Contas e acesso"]
    n_plataforma["Plataforma"]
  end
  n_agendamentos --> n_clientes
  n_agendamentos --> n_servicos
  n_agendamentos --> n_equipes
  n_agendamentos --> n_plataforma
  n_clientes --> n_equipes
  n_servicos --> n_equipes
  n_equipes --> n_contas
  n_equipes --> n_plataforma
  n_diretorio --> n_contas
  n_diretorio --> n_equipes
  n_painel --> n_agendamentos
  n_painel --> n_clientes
```

| Módulo | Tipo | Resumo | Itens construídos |
| --- | --- | --- | --- |
| [Agendamentos](agendamentos/MODULE.md) | produto | A agenda da clínica: horários por profissional, marcação, remarcação e cancelamento. O paciente agenda pelo link da clínica e recebe lembrete no WhatsApp. | 0 de 14 |
| [Clientes](clientes/MODULE.md) | produto | O cadastro dos pacientes da clínica, com contato, histórico e situação. É daqui que a recepção busca quem vai ser atendido. | 5 de 11 |
| [Serviços](servicos/MODULE.md) | produto | O que a clínica oferece: cada serviço com duração e preço. A agenda usa a duração para montar os horários. | 0 de 3 |
| [Equipes](equipes/MODULE.md) | produto | A clínica como equipe: membros, papéis, convites e o histórico do que cada um fez. Uma pessoa pode estar em mais de uma clínica. | 10 de 15 |
| [Diretório](diretorio/MODULE.md) | produto | A lista de profissionais e de clínicas cadastradas, com busca, filtros e página pública de cada um. | 8 de 16 |
| [Painel da clínica](painel/MODULE.md) | produto | A tela inicial de cada clínica, com os números do dia e os próximos atendimentos. | 3 de 3 |
| [Contas e acesso](contas/MODULE.md) | plataforma | Cadastro, entrada, senha, passkey, verificação em duas etapas e as preferências de cada pessoa. | 12 de 13 |
| [Plataforma](plataforma/MODULE.md) | plataforma | Fila de tarefas, cache e as tabelas internas do Laravel que mantêm o sistema rodando. | 7 de 7 |
<!-- specsfy:blueprint:end -->
