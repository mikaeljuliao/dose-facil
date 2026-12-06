# DoseFácil — Requisitos Funcionais

**Versão:** 1.3
**Revisado em:** 06/12/2026
**Status:** Baseline funcional do produto

Este documento resume o que a pessoa deve conseguir fazer no DoseFácil e as regras que não podem ser quebradas. “Implementado” descreve o produto observado; requisitos marcados “Parcial” ou “Pendente” são lacunas, não funções disponíveis.

## 1. Objetivo e limites

O DoseFácil ajuda principalmente pessoas idosas com dificuldade digital a organizar medicamentos, acompanhar lembretes, registrar medidas de saúde e encontrar ajuda de uso ou contatos de emergência.

O aplicativo organiza informações fornecidas pela pessoa. Não prescreve, diagnostica, substitui um profissional de saúde nem garante atendimento ou alarmes com a página fechada.

**Usuário previsto:** a pessoa que acompanha seus próprios cuidados. Um familiar ou cuidador pode ajudar presencialmente; contas compartilhadas e acesso remoto de cuidadores não existem nesta versão.

## 2. Requisitos funcionais essenciais

### A. Cadastrar e programar medicamentos

| ID | Requisito | Situação atual |
|---|---|---|
| RF-01 | Cadastrar, consultar, pesquisar e editar medicamentos e tratamentos; encerrar lembretes ou remover um cadastro sem apagar eventos passados. | Implementado |
| RF-02 | Orientar o cadastro em etapas, validar os campos necessários e permitir conferir as informações antes de salvar. Dados opcionais não devem impedir o cadastro. | Implementado |
| RF-03 | Configurar horários fixos, intervalo entre doses ou uso “quando precisar”, com os campos próprios de cada modalidade e datas de início/término quando aplicáveis. | Implementado |
| RF-04 | Usar somente dose, horário e instruções informados e confirmados pela pessoa a partir da receita, embalagem ou orientação profissional. Não inventar ou recomendar uma conduta. | Implementado |
| RF-05 | Gerar doses apenas para tratamentos ativos e dentro do período configurado. Medicamentos “quando precisar” não geram doses automáticas. | Implementado |

### B. Acompanhar e registrar o dia

| ID | Requisito | Situação atual |
|---|---|---|
| RF-06 | Em Início, destacar a próxima dose pendente e mostrar medicamento, quantidade, horário/tempo restante e situação das doses do dia. | Implementado |
| RF-07 | Ao chegar o horário, apresentar o lembrete enquanto a página está aberta; usar som e voz quando disponíveis e manter as mesmas informações e ações visíveis na tela. | Parcial: sem garantia em segundo plano |
| RF-08 | Permitir registrar explicitamente uma dose como tomada ou não tomada; guardar horário previsto e horário registrado e permitir corrigir o registro. Motivo de dose não tomada é opcional. | Implementado |
| RF-09 | Permitir adiar, silenciar ou reativar o lembrete e navegar entre doses sem marcar a dose como tomada nem alterar a programação original. | Implementado |
| RF-10 | Ler em voz alta o resumo do dia ou informações da dose, com controle para iniciar/parar. Se voz não funcionar, o fluxo visual continua disponível. | Implementado; depende do navegador |

### C. Consultar histórico e cuidados

| ID | Requisito | Situação atual |
|---|---|---|
| RF-11 | Consultar o histórico de medicamentos, distinguir horário previsto do registrado e filtrar os eventos por medicamento e situação. O histórico permanece acessível após encerrar ou remover o cadastro ativo. | Implementado |
| RF-12 | Calcular adesão somente com doses explicitamente registradas como tomadas ou não tomadas; não contar pendências nem doses futuras. Explicar a base do indicador. | Implementado |
| RF-13 | Registrar, consultar e excluir pressão arterial, glicemia, temperatura e peso, mantendo essas medidas separadas dos eventos de medicamentos. | Implementado |
| RF-14 | Consultar orientações de saúde informativas e com fonte identificada; não apresentar diagnóstico ou recomendação individual de tratamento. | Implementado |
| RF-15 | Consultar números de emergência e contatos pessoais; permitir gerenciar contatos e iniciar uma ligação pelo dispositivo quando suportado. | Implementado |
| RF-16 | Oferecer uma área “Como usar” para explicar o aplicativo, claramente diferente da área “Emergência”. | Implementado |

### D. Proteger e recuperar os dados

| ID | Requisito | Situação atual |
|---|---|---|
| RF-17 | Manter os dados após recarregar a página no mesmo navegador e informar que eles ficam neste dispositivo, sem sincronização ou backup automático. | Parcial: armazenamento local; aviso ao usuário precisa ser explícito |
| RF-18 | Exportar e restaurar uma cópia dos dados, validar o arquivo e pedir confirmação antes de importar ou substituir informações. Avisar que o arquivo contém dados pessoais de saúde. | Pendente |
| RF-19 | Permitir apagar os dados guardados pelo DoseFácil no dispositivo, explicando o que será removido e pedindo confirmação. | Pendente |

## 3. Regras de negócio

1. **Previsto não é realizado:** uma dose programada permanece pendente até uma ação explícita da pessoa. A passagem do horário não prova que foi tomada ou perdida.
2. **Registro real:** guardar separadamente o horário programado e o horário em que a pessoa informou a tomada.
3. **Sem deslocamento automático:** atraso ou adiamento não altera os próximos horários do tratamento.
4. **Correção consistente:** corrigir um registro deve atualizar a ocorrência e o histórico relacionado, sem manter duplicatas ou estados contraditórios.
5. **Uso “quando precisar”:** não cria horários automáticos; cada uso é registrado pela pessoa e respeita os limites que ela cadastrou a partir de orientação recebida.
6. **Sem decisão clínica:** o DoseFácil não escolhe medicamento, dose, horário, início, interrupção ou substituição de tratamento.
7. **Histórico preservado:** editar, encerrar ou remover um tratamento não reescreve nem apaga eventos já registrados.
8. **Adesão:** considerar apenas doses tomadas e doses explicitamente marcadas como não tomadas; excluir pendências e ocorrências futuras.
9. **Históricos separados:** eventos de medicamentos não se misturam com medidas de saúde.
10. **Limites do navegador:** som, voz e temporizador dependem do navegador, da página aberta e do dispositivo; não prometer alarme garantido em segundo plano.

## 4. Verificações de aceite do fluxo principal

- [ ] Cadastrar um medicamento com horário fixo, outro por intervalo e outro “quando precisar”; confirmar que cada modalidade valida os campos corretos.
- [ ] Conferir que Início mostra a próxima dose e o restante do dia; testar tomada, dose não tomada, correção, adiamento e silêncio.
- [ ] Confirmar que atraso ou adiamento não move a programação e que uma dose não muda de estado só porque o horário passou.
- [ ] Confirmar que o uso “quando precisar” não gera dose automática e que os limites configurados bloqueiam uso acima do permitido com explicação clara.
- [ ] Encerrar ou remover um medicamento e confirmar que os eventos anteriores continuam no histórico.
- [ ] Encontrar separadamente histórico de medicamentos, medidas de saúde, instruções de uso e contatos de emergência.
- [ ] Recarregar a aplicação e confirmar a persistência local; verificar se as lacunas RF-17 a RF-19 foram resolvidas antes de declarar esse fluxo completo.

## 5. Fora do escopo atual

Contas, sincronização entre dispositivos, compartilhamento remoto com cuidadores, notificações garantidas com a página fechada, prescrição eletrônica e recomendações clínicas não são funções desta versão. Compartilhamento futuro exige consentimento e controle de acesso; não deve ser inferido a partir do uso local.

## 6. Referências

- [OMS — Medication Without Harm](https://www.who.int/initiatives/medication-without-harm): segurança no uso de medicamentos.
- [Ministério da Saúde — Saúde da Pessoa Idosa](https://www.gov.br/saude/pt-br/assuntos/saude-de-a-a-z/s/saude-da-pessoa-idosa): autonomia, independência e diversidade no envelhecimento.
- [Requisitos não funcionais do DoseFácil](./non-functional-requirements.md): acessibilidade, privacidade, desempenho e qualidade.

**Consulta às fontes:** 06/12/2026.
