# DoseFácil — Requisitos Não Funcionais

**Versão:** 1.0
**Revisado em:** 06/12/2026
**Status:** Baseline para produto, design e desenvolvimento

Este documento define condições de qualidade para o DoseFácil. Os critérios são requisitos de produto, não declarações de conformidade já alcançada. As funcionalidades e regras do domínio estão em [Requisitos Funcionais e Regras de Negócio](./functional-specification.md).

## 1. Requisitos

| ID | Requisito | Critério de aceite |
|---|---|---|
| RNF-001 | **Compreensão e usabilidade:** as telas devem usar português brasileiro simples, nomes consistentes e ações descritas pelo resultado esperado. Evitar siglas, jargões, ícones sem rótulo e instruções que dependam de memória. | Em teste moderado com pessoas idosas e/ou cuidadores, pelo menos 4 de 5 participantes concluem sem ajuda cada tarefa essencial (ver §2), sem erro crítico nem interpretação equivocada sobre dose. Registrar dificuldades e repetir o teste após mudanças relevantes. |
| RNF-002 | **Acessibilidade:** interface e fluxos essenciais devem atender às WCAG 2.2 nível AA. | Validar por automação e inspeção manual: teclado, foco visível, ordem de foco, rótulos e mensagens para leitores de tela, contraste, ampliação e reflow. Automação isolada não constitui aceite. |
| RNF-003 | **Alvos de interação:** controles devem ser fáceis de localizar e tocar, inclusive para pessoas com destreza reduzida. | Adotar alvo mínimo de 48 × 48 CSS px para ações principais; controles menores devem ter espaçamento suficiente e ser exceção justificada. Não depender apenas de gesto, cor, som ou precisão motora. |
| RNF-004 | **Legibilidade e responsividade:** conteúdo essencial deve permanecer compreensível em telas pequenas, zoom e aumento de texto. | Sem perda de conteúdo ou função em largura equivalente a 320 CSS px e zoom de 200%; permitir ampliação de texto sem sobreposição ou corte de ações. |
| RNF-005 | **Segurança de uso:** o produto deve apoiar organização e registro, sem se apresentar como prescritor, diagnóstico ou serviço de emergência. | Não sugerir dose ou alteração de tratamento; não marcar dose como tomada ou perdida por inferência; mensagens de bloqueio devem explicar o motivo e orientar a conferir a informação de origem ou procurar um profissional quando apropriado. |
| RNF-006 | **Conteúdo de saúde:** orientações devem ter fonte identificável, linguagem acessível e escopo informativo. | Cada conteúdo de saúde deve registrar fonte oficial ou profissional, data de revisão e responsável pela validação. Conteúdo desatualizado ou sem origem não deve ser publicado como orientação clínica. |
| RNF-007 | **Privacidade e transparência:** dados de medicamentos e saúde devem ser tratados como dados pessoais sensíveis. | Explicar antes do uso onde os dados são armazenados, quem pode acessá-los e como apagá-los. Coletar apenas o necessário; não enviar dados de saúde a serviços externos sem necessidade explícita, base legal e informação adequada. A exclusão solicitada deve remover os dados persistidos sob controle do aplicativo. |
| RNF-008 | **Persistência e integridade:** a interface não pode confirmar uma gravação que falhou nem descartar silenciosamente alterações. | Após salvar, reabrir ou atualizar a aplicação e verificar a persistência dos registros. Em falha de armazenamento, informar o problema e não apresentar estado de sucesso. Manter consistentes medicamento, tratamento, dose prevista e evento histórico. |
| RNF-009 | **Limites de alarmes:** lembretes devem comunicar com precisão as condições necessárias para funcionar. | Informar que áudio e temporizador dependem da página, do navegador e do dispositivo; não prometer execução garantida com página fechada ou dispositivo suspenso. Se som ou síntese de voz não estiver disponível, manter controles e informação visual utilizáveis. |
| RNF-010 | **Desempenho percebido:** navegação e ações comuns devem responder sem demora que prejudique pessoas que dependem de feedback claro. | Como metas de campo no percentil 75: LCP ≤ 2,5 s, INP ≤ 200 ms e CLS ≤ 0,1. Enquanto não houver medição de campo, validar o fluxo principal em dispositivos móveis representativos e evitar regressões mensuráveis. |
| RNF-011 | **Compatibilidade:** funcionalidades essenciais devem funcionar em navegadores atuais de desktop e celular, com tamanhos de tela e métodos de entrada distintos. | Testar pelo menos navegadores Chromium, Firefox e Safari/WebKit em desktop ou dispositivos representativos, incluindo teclado, toque, recarregamento e permissões de áudio. Falhas de recursos opcionais não podem bloquear registro e consulta de doses. |
| RNF-012 | **Manutenibilidade e verificabilidade:** regras de domínio críticas devem ser compreensíveis, isoladas da apresentação quando possível e cobertas por testes. | Testar geração de doses, transições de estado, adiamento, limites de uso conforme necessário e preservação do histórico para casos normais e limites. Mudanças nas regras devem atualizar testes e esta especificação na mesma alteração. |

## 2. Tarefas essenciais para validação de usabilidade

Os testes devem incluir pessoas com diferentes níveis de familiaridade digital e, quando possível, pessoas idosas que representem o público pretendido. A participação de cuidadores complementa, mas não substitui, a avaliação com usuários idosos.

1. Identificar a próxima dose e entender se ela está pendente.
2. Registrar uma dose como tomada e localizar essa informação no histórico.
3. Adiar um lembrete e entender que isso não altera os próximos horários.
4. Cadastrar um medicamento e reconhecer quais dados devem ser copiados da orientação recebida.
5. Encontrar a explicação de como usar o aplicativo, sem confundi-la com atendimento de emergência.
6. Encontrar orientações ou contatos de emergência e entender que o aplicativo não substitui atendimento.
7. Localizar onde os dados são guardados e como apagar os registros.

Um erro crítico inclui, por exemplo, a pessoa interpretar que uma dose foi tomada quando apenas adiou o alarme, ou acreditar que o aplicativo garante que o alarme tocará com a página fechada. Erros críticos devem ser corrigidos antes de considerar o fluxo aprovado.

## 3. Limites conhecidos da versão atual

No momento da revisão, a aplicação persiste os dados no `localStorage` do navegador, sem conta, sincronização ou backup automático. Esse armazenamento não deve ser descrito como criptografado. Temporizadores, alarmes e síntese de voz dependem dos recursos e do estado do navegador e do dispositivo. Esses limites precisam aparecer na experiência do usuário; os requisitos acima não afirmam que já estejam totalmente atendidos.

## 4. Referências

- [W3C — Web Content Accessibility Guidelines (WCAG) 2.2](https://www.w3.org/TR/WCAG22/): critérios de acessibilidade para conteúdo web.
- [W3C — Making Content Usable for People with Cognitive and Learning Disabilities](https://www.w3.org/TR/coga-usable/): recomendações complementares para necessidades cognitivas e de aprendizagem.
- [W3C — Understanding Success Criterion 2.5.8: Target Size (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html): referência para alvos de interação; o alvo de 48 px deste produto é uma meta de design mais ampla, não o mínimo exigido pela WCAG.
- [Lei nº 13.709/2018 — Lei Geral de Proteção de Dados Pessoais (Planalto)](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm): inclui dados referentes à saúde na definição de dados pessoais sensíveis.
- [Web Vitals — Google for Developers](https://web.dev/articles/vitals): metas recomendadas para LCP, INP e CLS.
- [OMS — Medication Without Harm](https://www.who.int/initiatives/medication-without-harm): segurança medicamentosa.
- [Ministério da Saúde — Saúde da Pessoa Idosa](https://www.gov.br/saude/pt-br/assuntos/saude-de-a-a-z/s/saude-da-pessoa-idosa): cuidado centrado na pessoa, autonomia e heterogeneidade do envelhecimento.

**Consulta às fontes:** 06/12/2026.
