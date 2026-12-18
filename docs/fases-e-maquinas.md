# Fases por prontidão e treinos só com máquinas

Documento para o Claude Code aplicar no CentralDeTreino (sistema unificado, perfis Bruno e Talita). Coloque em `docs/fases-e-maquinas.md`.

São duas mudanças, e as duas valem para os dois planos:

- **Parte A: fase por prontidão.** A pessoa deixa de escolher quantas semanas a fase dura. A fase termina quando ela cumpre critérios que o app calcula com o que já registra.
- **Parte B: só máquinas, smith e polia.** Saem os exercícios com halter ou barra livre, o Pallof press (com a prancha lateral), o supino inclinado na máquina (a academia não tem) e os tríceps francês e testa.

> **Depois deste documento:** o `docs/treino-5-dias.md` mudou duas coisas daqui. O **teste 3 da Parte B** ("nenhum 'liberado' ou 'alternativa' tem halter ou barra em `requer`") foi substituído pelo **teste 5** de lá, porque os superiores do treino de 5 dias do Bruno passaram a usar halter e barra: a proibição vale por treino, e não por banco. E **nenhum exercício do Bruno fica mais `fora`** por sair de um treino: os dez que saíram aqui viraram `alternativa`, para aparecerem na troca livre; só o supino inclinado na máquina continua `fora`, porque a academia não tem o aparelho. Os nomes dos exercícios de polia também mudaram (Parte C de lá); os ids, não.

## Como trabalhar

1. Crie uma branch, por exemplo `fases-e-maquinas`.
2. Leia antes: `CLAUDE.md`, `docs/treino-hipertrofia-bruno.md`, `js/planos/bruno/` e `js/planos/talita/` (`exercicios.js`, `modelos.js`, `regras.js`), `js/treino/regras-do-ciclo.js`, `js/treino/gerador.js`, `js/treino/progressao.js` e as telas `hoje.js`, `novo-ciclo.js` e `ciclo.js`. Os nomes de funções citados aqui vêm do código de antes da unificação e podem ter mudado. O que vale é a intenção.
3. **A carga fica guardada pelo id do exercício.** Nunca reaproveite um id para outro exercício. O exercício que sai continua no banco com `status: 'fora'`, para o histórico não sumir. Exercício novo ganha id novo.
4. Não mude o que este documento não pede. Se achar algo estranho, anote no fim do trabalho.
5. Ao terminar: rode os testes das duas partes, atualize o teste de referência da unificação (os treinos mudam de propósito), suba a versão do cache no `sw.js` e atualize a documentação (última seção).

---

## Parte A: fase por prontidão

### O problema

Hoje a pessoa escolhe a fase e "Por quantas semanas?" (de 1 a 5). Quando o ciclo acaba, `sugerirProximoCiclo` sugere a próxima fase se a constância do ciclo for de 80% ou mais. Como a duração é escolhida por ela, um ciclo de Readaptação de 1 semana, com 1 dia por semana e 1 treino feito, dá "1 de 1 (100%)" e o app sugere a Construção.

### A regra nova

A fase não tem mais duração escolhida. Ela continua até a pessoa cumprir **todos** os critérios da passagem:

| Critério | Adaptação → Construção | Construção → Consolidação |
|---|---|---|
| Tempo mínimo na fase | Bruno: 3 semanas. Talita: 4 semanas | 4 semanas |
| Prática | Cada exercício da fase feito 3 vezes ou mais | Igual, incluindo os que entram na Construção |
| Cargas | **Firmes:** em 80% dos exercícios, nenhuma série abaixo do mínimo da faixa nas 2 últimas vezes | **Subindo:** força estimada maior que no começo da fase em 2 de cada 3 exercícios, e nenhum com carga baixada nas últimas 2 semanas |
| Dor articular | Nenhuma marcada nas últimas 2 semanas | Igual |
| Constância | 80% ou mais nas 2 últimas semanas da fase | Igual |

Os ids das fases continuam `adaptacao`, `construcao`, `consolidacao` e `leve`. No app, o Bruno vê Readaptação, Construção, Hipertrofia e Semana de alívio; a Talita, Adaptação, Construção, Consolidação e Semana leve.

As outras passagens:

- **Consolidação → semana leve:** deixa de ser prontidão e vira gatilho de cansaço. Depois de 3 semanas completas na fase, ela entra quando aparecer cansaço: 2 exercícios ou mais com carga baixada nas últimas 2 semanas, ou dor articular marcada nas últimas 2 semanas. Se não aparecer, ela entra ao completar 6 semanas.
- **Semana leve → Construção:** depois de 7 dias, como hoje.
- **Pausa:** mais de 14 dias sem treinar leva de volta à Adaptação (essa regra já existe). Agora a volta é marcada como **retorno**, com mínimo de 2 semanas e prática de 2 vezes por exercício. Os outros critérios são iguais.
- **Fase travada:** se a fase passar 2 semanas do tempo mínimo sem fechar, o card mostra o que está travando, com a dica do plano (ver "Telas").

A pessoa pode avançar antes, como hoje. A fase sugerida vem marcada, mas dá para escolher outra. Avançar sem estar pronta mostra um aviso curto, sem bloquear.

Por que esses critérios: tendões se adaptam mais devagar que o músculo (Mersmann 2021, Frontiers in Physiology), então treinar mais dias na semana não encurta a fase. Em quem não treinava, a carga do agachamento parou de variar na 3ª sessão nas mulheres e na 4ª nos homens (Silva-Batista 2011, Motriz), daí as 3 vezes. E a semana leve costuma vir a cada 4 a 6 semanas, planejada ou encaixada quando bate o cansaço (Bell 2023 e Rogerson 2024, Sports Medicine – Open).

### Parâmetros por plano

Os números ficam no `regras.js` de cada plano (por exemplo, num objeto `prontidao`), não no motor:

| Parâmetro | Bruno | Talita |
|---|---|---|
| Tempo mínimo na Adaptação | 3 semanas | 4 semanas |
| Tempo mínimo na Construção | 4 semanas | 4 semanas |
| Prática mínima por exercício | 3 vezes | 3 vezes |
| Cargas firmes (Adaptação) | 80% dos exercícios | 80% |
| Força subindo (Construção) | 2 de cada 3 exercícios | 2 de cada 3 |
| Semana leve por cansaço depois de | 3 semanas completas de Consolidação | 3 semanas |
| Semana leve de qualquer jeito ao completar | 6 semanas de Consolidação | 6 semanas |
| Exercícios com carga baixada que contam como cansaço | 2 | 2 |
| Janela da dor | 14 dias | 14 dias |
| Constância mínima | 80% nas 2 últimas semanas | igual |
| Retorno depois de pausa: tempo mínimo e prática | 2 semanas e 2 vezes | igual |
| Pausa que leva ao retorno | mais de 14 dias sem treinar | igual |
| Folga até mostrar o que trava | 2 semanas além do tempo mínimo | igual |

O campo `semanas` de `FASES` deixa de decidir a duração. Pode sair, ou ficar só para textos.

### Como calcular

Crie uma função no motor, por exemplo `prontidao(estado, data)`, usada pelo Início, pelo Novo ciclo e pela tela do Ciclo. Ela devolve a fase atual, a próxima, a lista de critérios (cada um com `ok`, um texto curto e o que falta) e se a pessoa está pronta.

Definições:

- **Início da fase:** `ciclo.inicioDaFase` (campo novo, ver "Dados"). Semanas na fase = dias desde o início da fase ÷ 7, arredondado para baixo.
- **Treinos da fase:** as sessões de todos os ciclos desde o início da fase, incluindo os dias a mais. A fase atravessa ciclos quando a pessoa muda os dias por semana.
- **Exercícios da fase:** os exercícios dos treinos do ciclo ativo, já com a troca da Construção resolvida (`semana5`). Os dias a mais não entram nesta lista.
- **Um treino conta para o exercício X** quando teve pelo menos 1 série feita de X, da alternativa de X ou de um exercício que saiu com `contaComo: X` (Parte B). Assim, quem trocou pela alternativa ou acabou de passar pela troca de exercícios não perde a prática.
- **Registros de carga de X:** as séries feitas na fase com o id de X ou com o id da alternativa, um id de cada vez (cada um tem carga própria). Use o que tiver mais registros. O `contaComo` **não** vale para cargas.

Os 5 critérios:

1. **Tempo:** dias desde o início da fase ≥ 7 × tempo mínimo. Texto: "Semana 2 de 3".
2. **Prática:** todo exercício da fase com pelo menos 3 treinos contados (2 no retorno). O que falta: o exercício com menos treinos, por exemplo "Stiff no smith: 2 de 3".
3. **Cargas.**
   - **Na Adaptação, cargas firmes:** para cada exercício, pegue os 2 últimos registros. O exercício passa quando, nos dois, todas as séries feitas chegaram ao mínimo da faixa (em repetições ou segundos) e ele não foi encerrado por dor. Precisam passar 80% dos exercícios da fase, arredondado para cima. Exercício com menos de 2 registros não passa.
   - **Na Construção, força subindo:** para cada exercício, compare o primeiro e o último registro da fase. A força estimada de um registro é a maior, entre as séries, de `carga × (1 + repetições ÷ 30)` (fórmula de Epley). Sem carga (peso do corpo, segundos, barra assistida), vale a maior quantidade de repetições ou segundos. Subiu quando o último é maior que o primeiro. Precisam subir 2/3 dos exercícios da fase, arredondado para cima. **E** nenhum exercício pode ter tido a carga baixada nas últimas 2 semanas: 3 registros seguidos com mais da metade das séries abaixo do mínimo, com o 3º dentro da janela. É a mesma regra de `avaliarExercicio` em `progressao.js`.
4. **Dor articular:** nenhum registro com `joelho: true` (o botão de dor da sessão) nos últimos 14 dias. Texto: "Dor marcada em 20/11 (Agachamento no smith). Libera em 04/12 se não marcar de novo."
5. **Constância:** nas 2 últimas semanas completas da fase, feitos ÷ planejados ≥ 80%. A semana em andamento entra no lugar da mais antiga se a meta dela já foi batida. A conta é a do `constancia` atual: planejados = dias por semana do ciclo ativo naquela semana, e cada dia a mais feito conta nos dois lados.

Consolidação: em vez dos critérios, a função devolve se é hora da semana leve e o motivo. É hora quando as semanas na fase são 6 ou mais, ou quando são 3 ou mais e há 2 exercícios ou mais com carga baixada nas últimas 2 semanas, ou dor nos últimos 14 dias.

Semana leve: pronta quando completa 7 dias.

Retorno: se o último treino foi há mais de 14 dias, a sugestão é a Adaptação com `retorno: true`. Num ciclo com `retorno`, o tempo mínimo e a prática são os do retorno.

### Dados

- O ciclo ganha `inicioDaFase` (data ISO) e, quando for o caso, `retorno: true`.
- Um ciclo novo com a mesma fase do anterior herda `inicioDaFase` e `retorno`, desde que o último treino não tenha sido há mais de 14 dias. Isso cobre a mudança de dias e o ciclo encerrado e recomeçado. Com fase diferente, `inicioDaFase` é a data de início do ciclo.
- `semanas` sai de `criarCiclo`, da tela de Novo ciclo e de `CONFIG.semanasPorCiclo`. Ciclos antigos podem manter o campo, que só não decide mais nada. `cicloConcluido` e `fimPrevisto` deixam de ser usados.
- Migração ao carregar o estado: um ciclo sem `inicioDaFase` recebe o início do primeiro ciclo da sequência de ciclos seguidos com a mesma fase, em ordem de início.
- A aba Ciclos da planilha não usa `semanas` e não precisa mudar. Se for simples, acrescente a coluna "Início da fase".

### Telas

- **Novo ciclo:** sai o bloco "Por quantas semanas?" e o texto de ajuda dele. A sugestão vem da prontidão, por exemplo "Pronto: os 5 critérios da Readaptação foram cumpridos" ou "Ainda faltam 2 critérios: continua na Readaptação". Os lembretes de cada plano continuam (cintura, bioimpedância, passar para 4 dias, check-up). Se a pessoa marcar uma fase à frente da sugerida sem estar pronta, mostre um aviso curto: "Faltam 2 de 5 critérios. Dá para avançar, mas o plano sugere esperar."
- **Início:** sai o aviso de fim de ciclo (`avisoDeFimDoCiclo`). No lugar, um card da fase, no mesmo estilo:
  - Adaptação e Construção: "Rumo à Construção · 3 de 5", com os 5 critérios marcados como cumpridos ou não e o que falta em cada um. Quando fechar tudo: "Pronto para a Construção" e o botão "Começar a Construção", que abre o Novo ciclo com a fase marcada.
  - Consolidação: "Hipertrofia · semana 4" e "A semana leve entra quando aparecer cansaço, ou ao completar 6 semanas". Quando for a hora: "Hora da semana leve", com o motivo e o botão.
  - Semana leve: "Termina em 02/12". Depois disso: "Hora da nova rodada", com o botão para a Construção.
  - Retorno: "Você ficou 18 dias sem treinar. O plano sugere voltar pela Readaptação", com o botão.
  - Fase travada (2 semanas além do tempo mínimo sem fechar): destaque nos critérios que faltam, com a dica. Cargas: "Cargas paradas: rever sono, proteína e comida antes de mexer no treino." Constância: "Planeje menos dias por semana e cumpra todos." Dor: "Se a dor volta, procure um fisioterapeuta ou ortopedista." Prática: o exercício que falta.
- **Ciclo:** no lugar de "durante N semanas" e de "De X a Y, semana N de M", mostre "Readaptação · 3 dias por semana" e "Semana 2 da fase, desde 09/11 (mínimo de 3)". A barra de semanas (`semanasDoCiclo`) pode mostrar as semanas da fase até o mínimo, ou sair.
- Textos da interface e comentários que falam em "semana 5", "semanas 1 a 4" ou "semana 13" passam a falar na fase.

### Testes da Parte A

Teste o motor no Node, como na unificação, com estados montados à mão e a data de hoje fixa:

1. Adaptação com 1 dia por semana, 1 treino feito, 8 dias depois: não está pronta (tempo e prática).
2. Bruno, 3 dias por semana, 3 semanas completas, todos os treinos feitos, sem série abaixo da faixa e sem dor: pronto. Com 2 semanas e 6 dias: não está pronto (tempo).
3. Talita no mesmo cenário, com 3 semanas: não está pronta, porque o mínimo dela é 4.
4. Igual ao 2, com dor marcada há 10 dias: não está pronto. Com a dor há 15 dias: pronto.
5. Mudança de 3 para 4 dias na semana 2: a fase continua com o mesmo `inicioDaFase`, e os treinos de antes contam.
6. Exercício trocado pela alternativa em 1 dos 3 treinos: a prática conta 3.
7. Treinos com um exercício que saiu (`contaComo`) contam para a prática do novo, mas não para as cargas.
8. Construção com 4 semanas e força subindo em só metade dos exercícios: não está pronta. Com 2/3: pronta. Com um exercício com carga baixada há 5 dias: não está pronta.
9. Consolidação com 2 semanas completas e 2 exercícios baixando: ainda não é hora. Com 3 semanas completas e 2 baixando: semana leve. Com 6 semanas completas sem cansaço: semana leve.
10. Semana leve com 7 dias: Construção.
11. Último treino há 15 dias: Adaptação com `retorno`. Fica pronta com 2 semanas e 2 vezes cada exercício.
12. Ciclos antigos sem `inicioDaFase`, depois da migração: mesmo resultado que ciclos novos.

---

## Parte B: só máquinas, smith e polia

### Regras da troca

- Sai tudo que usa halter ou barra livre. Entram máquinas, smith e polia. O smith conta como máquina, porque a barra corre guiada.
- Peso do corpo, caneleira e elástico continuam onde já estão: não são halter nem barra.
- O Pallof press sai, com a alternativa dele (prancha lateral). No lugar entra a prancha.
- O supino inclinado na máquina sai, porque a academia não tem.
- Os tríceps francês e testa saem. No lugar entra o tríceps na polia alta, corda.
- Todo exercício continua com uma alternativa, também em máquina, smith, polia ou peso do corpo.
- Para o teste ficar automático, os exercícios no smith passam a ter `requer: ['maquina']` (hoje estão com `['barra']`).
- Os campos novos seguem o padrão do banco (`e(...)` para principais e `alt(...)` para alternativas). `contaComo` é um campo novo, só nos que saem.

### Plano do Bruno (`js/planos/bruno/`)

#### Resumo das trocas

| Sai | Entra | Onde |
|---|---|---|
| Agachamento goblet e agachamento livre com barra | Agachamento no smith (sem troca na Construção) | Treino A, Treino único, Inferior A, Pernas A |
| Afundo búlgaro (Construção) | Búlgaro no smith (Construção) | Treino C, Inferior B, Pernas B |
| Stiff | Stiff no smith | Treino B, Treino único, Inferior A, Pernas A |
| Supino reto com halteres | Supino na máquina | Treino A, Treino único, Superior A, Empurrar A e B |
| Supino reto com barra (Construção) | Supino no smith (Construção) | Superior A, Empurrar A |
| Supino inclinado com halteres e supino inclinado na máquina | Supino inclinado no smith | Treino C, Superior B, Empurrar A e B |
| Remada unilateral com halter | Remada na polia média, um braço | Treino C, Superior B, Puxar A |
| Desenvolvimento com halteres sentado | Desenvolvimento na máquina | Treino B, Treino único, Superior A, Empurrar A |
| Elevação lateral (halteres) | Elevação lateral na polia baixa, um braço | Treino A, Treino único, Superior A e B, Empurrar A |
| Rosca direta | Rosca na polia baixa, barra | Treino A, Treino único, Superior A, Puxar A |
| Rosca martelo | Rosca martelo na polia baixa, corda | Treino B, Superior B, Puxar A e B |
| Tríceps francês com halter | Tríceps na polia alta, corda | Treino C, Superior B, Empurrar B |
| Pallof press | Prancha, 2×30–45 s | Treino B, Inferior B, Empurrar B |

#### Exercícios novos

| id | Nome | Grupo | Região | Tipo | Incremento | Requer | Status | Alternativa | Por lado | Dica |
|---|---|---|---|---|---|---|---|---|---|---|
| `stiff-smith` | Stiff no smith | Posterior e glúteo | inferiores | composto | 2.5 | maquina | liberado | `pull-through` | não | Barra do smith na frente das coxas; joelhos levemente dobrados e parados; o quadril vai para trás até alongar o posterior, sem arredondar a lombar. |
| `bulgaro-smith` | Búlgaro no smith | Pernas e glúteo | inferiores | composto | 2.5 | maquina | liberado | `leg-press-unilateral` | sim | Pé de trás num banco atrás do smith, tronco levemente à frente; descer o joelho de trás em direção ao chão. Começar só com a barra. |
| `leg-press-unilateral` | Leg press unilateral | Pernas e glúteo | inferiores | composto | 5 | maquina | alternativa | — | sim | Uma perna por vez, pé no meio da plataforma; descer até o joelho dobrar uns 90°, sem tirar o quadril do encosto. |
| `supino-inclinado-smith` | Supino inclinado no smith | Peito | superiores | composto | 2.5 | maquina | liberado | `crossover-baixo` | não | Banco a 30–45° embaixo da barra, travas na altura do peito; descer até a parte de cima do peito, sem jogar os ombros para a frente. |
| `crossover-baixo` | Crucifixo na polia baixa, de baixo para cima | Peito | superiores | isolado | 2.5 | polia | alternativa | — | não | Polias embaixo; subir as mãos até a altura dos ombros, com os cotovelos levemente dobrados. Puxa mais a parte de cima do peito. |
| `crucifixo-polia` | Crucifixo na polia média | Peito | superiores | isolado | 2.5 | polia | alternativa | — | não | Polias na altura dos ombros; fechar os braços à frente do peito com os cotovelos levemente dobrados, sem bater as mãos. |
| `remada-unilateral-polia` | Remada na polia média, um braço | Costas | superiores | composto | 2.5 | polia | liberado | `remada-articulada` | sim | Pegador na polia média ou baixa; puxar o cotovelo para trás junto ao corpo, sem girar o tronco. |
| `elevacao-lateral-maquina` | Elevação lateral na máquina | Ombros | superiores | isolado | 2.5 | maquina | alternativa | — | não | Cotovelos apoiados nas almofadas; subir até a altura dos ombros, sem encolher. |

#### Mudanças nos que ficam

| id | Campos | Dica nova |
|---|---|---|
| `agachamento-smith` | requer `maquina` · alternativa `hack-machine` | Pés um pouco à frente da barra; descer até onde a coluna fica neutra. As travas servem de limite. |
| `supino-maquina` | status `liberado` · alternativa `supino-smith` | — |
| `supino-smith` | status `liberado` · requer `maquina` · incremento `2.5` · alternativa `supino-maquina` | Banco embaixo da barra, travas ajustadas na altura do peito; descer até a linha do peito. |
| `desenvolvimento-maquina` | status `liberado` · alternativa `desenvolvimento-smith` | — |
| `desenvolvimento-smith` | status `alternativa` · grupo `Ombros` · tipo `composto` · incremento `2.5` · requer `maquina` | Banco com encosto embaixo da barra; descer até a altura do queixo, sem arquear a lombar. Nome: "Desenvolvimento no smith, sentado". |
| `pull-through` | status `alternativa` · grupo `Posterior e glúteo` · tipo `composto` · incremento `2.5` · requer `polia` | De costas para a polia baixa, corda entre as pernas; o quadril vai para trás e volta contraindo o glúteo. |
| `elevacao-lateral-polia` | alternativa `elevacao-lateral-maquina` | — |
| `crucifixo-maquina` | alternativa `crucifixo-polia` | — |
| `rosca-polia` | alternativa `rosca-corda` | — |
| `rosca-corda` | status `liberado` · alternativa `rosca-polia` | — |
| `triceps-corda` | status `liberado` · alternativa `triceps-polia` | — |
| `elevacao-pelvica` | — | Na máquina ou no smith, com proteção no quadril; pausa de 1 s em cima, sem arquear a lombar. |

#### Saem (`status: 'fora'`)

| id | Nome atual | Conta como |
|---|---|---|
| `agachamento-goblet` | Agachamento goblet | `agachamento-smith` |
| `agachamento-livre` | Agachamento livre com barra | `agachamento-smith` |
| `stiff` | Stiff (terra romeno) | `stiff-smith` |
| `agachamento-bulgaro` | Afundo búlgaro | `bulgaro-smith` |
| `afundo-smith` | Afundo no smith | `bulgaro-smith` |
| `supino-halteres` | Supino reto com halteres | `supino-maquina` |
| `supino-barra` | Supino reto com barra | `supino-smith` |
| `supino-inclinado-halteres` | Supino inclinado com halteres | `supino-inclinado-smith` |
| `supino-inclinado-maquina` | Supino inclinado na máquina | `supino-inclinado-smith` |
| `crucifixo-halteres` | Crucifixo com halteres | `crucifixo-polia` |
| `remada-unilateral` | Remada unilateral com halter | `remada-unilateral-polia` |
| `desenvolvimento-halteres` | Desenvolvimento com halteres sentado | `desenvolvimento-maquina` |
| `elevacao-lateral` | Elevação lateral | `elevacao-lateral-polia` |
| `rosca-direta` | Rosca direta | `rosca-polia` |
| `rosca-martelo` | Rosca martelo | `rosca-corda` |
| `triceps-frances` | Tríceps francês com halter | `triceps-corda` |
| `triceps-testa` | Tríceps testa | `triceps-corda` |
| `pallof` | Pallof press | `prancha` |
| `prancha-lateral` | Prancha lateral | `prancha` |

Mantenha nome, grupo e região de cada um, para o histórico continuar legível.

#### Treinos

As séries são as da Construção, como hoje no `modelos.js`; o gerador continua ajustando para cada fase. "(X na Construção)" é o `semana5` da linha.

Corpo inteiro (1 a 3 dias):

| Ordem | Treino A (`inteiro-a`) | Treino B (`inteiro-b`) | Treino C (`inteiro-c`) |
|---|---|---|---|
| 1 | Agachamento no smith 3×8–12 | Stiff no smith 3×8–12 | Agachamento no smith 3×8–12 (Búlgaro no smith na Construção) |
| 2 | Supino na máquina 3×8–12 | Desenvolvimento na máquina 3×8–12 | Supino inclinado no smith 3×8–12 |
| 3 | Puxada frente 3×8–12 | Remada baixa 3×8–12 | Remada na polia média, um braço 3×8–12 por lado |
| 4 | Mesa flexora 3×10–15 | Leg press 45° 3×8–12 | Elevação pélvica 3×8–12 |
| 5 | Elevação lateral na polia baixa, um braço 3×12–15 | Crucifixo na máquina 2×10–15 | Cadeira extensora 2×10–15 |
| 6 | Tríceps na polia alta, barra 2×10–15 | Rosca martelo na polia baixa, corda 2×10–15 | Face pull na polia alta, corda 2×12–15 |
| 7 | Rosca na polia baixa, barra 2×10–15 | Panturrilha em pé 3×10–15 | Tríceps na polia alta, corda 2×10–15 |
| 8 | Prancha 3×30–45 s | Prancha 2×30–45 s | Abdominal ajoelhado na polia alta, corda 2×10–15 |

Treino único (1 dia):

| Ordem | Treino único (`inteiro-unico`) |
|---|---|
| 1 | Agachamento no smith 3×8–12 |
| 2 | Supino na máquina 3×8–12 |
| 3 | Remada baixa 3×8–12 |
| 4 | Stiff no smith 3×8–12 |
| 5 | Desenvolvimento na máquina 3×8–12 |
| 6 | Puxada frente 3×8–12 |
| 7 | Leg press 45° 3×8–12 |
| 8 | Elevação lateral na polia baixa, um braço 3×12–15 |
| 9 | Rosca na polia baixa, barra 2×10–15 |
| 10 | Tríceps na polia alta, barra 2×10–15 |

Inferior e superior (4 dias):

| Ordem | Inferior A (`inferior-a`) | Superior A (`superior-a`) | Inferior B (`inferior-b`) | Superior B (`superior-b`) |
|---|---|---|---|---|
| 1 | Agachamento no smith 3×8–12 | Supino na máquina 3×8–12 (Supino no smith na Construção) | Leg press 45° 3×8–12 | Supino inclinado no smith 3×8–12 |
| 2 | Stiff no smith 3×8–12 | Puxada frente 3×8–12 | Agachamento no smith 3×8–12 (Búlgaro no smith na Construção) | Puxada frente 3×8–12 (Barra fixa assistida na Construção) |
| 3 | Hack machine 3×8–12 | Desenvolvimento na máquina 3×8–12 | Elevação pélvica 3×8–12 | Remada na polia média, um braço 3×8–12 por lado |
| 4 | Mesa flexora 3×10–15 | Remada baixa 3×8–12 | Cadeira flexora 3×10–15 | Crucifixo na máquina 3×10–15 |
| 5 | Cadeira extensora 2×10–15 | Elevação lateral na polia baixa, um braço 3×12–15 | Cadeira extensora 3×10–15 | Elevação lateral na polia baixa, um braço 3×12–15 |
| 6 | Panturrilha em pé 3×10–15 | Tríceps na polia alta, barra 3×10–15 | Panturrilha sentada 3×12–15 | Face pull na polia alta, corda 2×12–15 |
| 7 | Prancha 3×30–45 s | Rosca na polia baixa, barra 3×10–15 | Prancha 2×30–45 s | Rosca martelo na polia baixa, corda 2×10–15 |
| 8 | — | — | — | Tríceps na polia alta, corda 2×10–15 |

Empurrar, puxar e pernas (5 e 6 dias):

| Ordem | Empurrar A (`empurrar-a`) | Puxar A (`puxar-a`) | Pernas A (`pernas-a`) |
|---|---|---|---|
| 1 | Supino na máquina 3×8–12 (Supino no smith na Construção) | Puxada frente 3×8–12 | Agachamento no smith 3×8–12 |
| 2 | Desenvolvimento na máquina 3×8–12 | Remada baixa 3×8–12 | Stiff no smith 3×8–12 |
| 3 | Supino inclinado no smith 3×8–12 | Remada na polia média, um braço 3×8–12 por lado | Leg press 45° 3×8–12 |
| 4 | Elevação lateral na polia baixa, um braço 3×12–15 | Face pull na polia alta, corda 3×12–15 | Mesa flexora 3×10–15 |
| 5 | Tríceps na polia alta, barra 3×10–15 | Rosca na polia baixa, barra 3×10–15 | Panturrilha em pé 3×10–15 |
| 6 | Prancha 2×30–45 s | Rosca martelo na polia baixa, corda 2×10–15 | Abdominal ajoelhado na polia alta, corda 2×10–15 |

| Ordem | Empurrar B (`empurrar-b`) | Puxar B (`puxar-b`) | Pernas B (`pernas-b`) |
|---|---|---|---|
| 1 | Supino na máquina 3×8–12 | Puxada frente 3×8–12 (Barra fixa assistida na Construção) | Agachamento no smith 3×8–12 (Búlgaro no smith na Construção) |
| 2 | Supino inclinado no smith 3×8–12 | Remada na máquina 3×8–12 | Elevação pélvica 3×8–12 |
| 3 | Crucifixo na máquina 3×10–15 | Crucifixo inverso na máquina 3×12–15 | Hack machine 3×8–12 |
| 4 | Elevação lateral na polia baixa, um braço 3×12–15 | Rosca na polia baixa, barra 3×10–15 | Cadeira extensora 3×10–15 |
| 5 | Tríceps na polia alta, corda 3×10–15 | Rosca martelo na polia baixa, corda 2×10–15 | Cadeira flexora 3×10–15 |
| 6 | Prancha 2×30–45 s | — | Panturrilha sentada 3×12–15 |

Os compostos continuam nas mesmas posições de antes. Por isso as séries a mais da Hipertrofia (3 primeiros compostos) e o aquecimento (1º composto de cada região) caem nos mesmos lugares.

### Plano da Talita (`js/planos/talita/`)

#### Resumo das trocas

| Sai | Entra | Onde |
|---|---|---|
| Agachamento no banco (com halter) | Agachamento no smith | Treino A, Inferior A |
| Stiff com halteres | Stiff no smith | Treino B, Inferior B |
| Supino com halteres | Supino no smith | Treino C, Superior B |
| Desenvolvimento sentada (máquina ou halteres) | Desenvolvimento na máquina | Treino B, Superior A |
| Elevação lateral (halteres) | Elevação lateral na polia baixa, um braço | Treino C, Superior A |
| Rosca direta ou alternada | Rosca na polia baixa, barra | Treino B, Superior A |
| Pallof press | Prancha, 2×20–30 s | Treino B, Inferior B |
| Pallof press do Cardio + core | Dead bug, 2×8–12 por lado | Cardio + core (já tem prancha inclinada; duas pranchas seguidas ficariam repetidas) |

O agachamento no banco continua como alternativa do agachamento no smith, só com o peso do corpo.

#### Exercícios novos

| id | Nome | Grupo | Região | Tipo | Incremento | Requer | Status | Alternativa | Por lado | Dica |
|---|---|---|---|---|---|---|---|---|---|---|
| `stiff-smith` | Stiff no smith | Posterior e glúteo | inferiores | composto | 2.5 | maquina | liberado | `pull-through` | não | Barra do smith na frente das coxas; joelhos levemente dobrados e parados; o quadril vai para trás. Comece leve. |
| `supino-smith` | Supino no smith | Peito | superiores | composto | 2.5 | maquina | liberado | `supino-maquina` | não | Banco embaixo da barra, travas na altura do peito; descer até a linha do peito, cotovelos um pouco abaixo dos ombros. |
| `panturrilha-smith` | Panturrilha em pé no smith | Panturrilha | inferiores | isolado | 5 | maquina | alternativa | — | não | Pontas dos pés num step embaixo da barra; subir os calcanhares e pausar em cima. |
| `rosca-corda` | Rosca martelo na polia baixa, corda | Bíceps e antebraço | superiores | isolado | 2.5 | polia | alternativa | — | não | Pegada neutra na corda, cotovelos parados ao lado do corpo. |
| `triceps-corda` | Tríceps na polia alta, corda | Tríceps | superiores | isolado | 2.5 | polia | alternativa | — | não | Cotovelos colados ao corpo; abrir a corda no fim do movimento. |
| `elevacao-lateral-maquina` | Elevação lateral na máquina | Ombros | superiores | isolado | 2.5 | maquina | alternativa | — | não | Cotovelos apoiados nas almofadas; subir até a altura dos ombros, sem encolher. |

#### Mudanças nos que ficam

| id | Campos | Dica nova |
|---|---|---|
| `agachamento-smith` | requer `maquina` | — |
| `agachamento-banco` | status `alternativa` · incremento `0` · requer vazio (peso do corpo) | Sentar e levantar do banco, sem peso. Banco alto no começo; desça só até onde não incomoda. |
| `elevacao-pelvica` | — | Na máquina ou no smith, com proteção no quadril; joelhos a cerca de 90° no topo. |
| `panturrilha` | alternativa `panturrilha-smith` | — |
| `remada-baixa` | alternativa `remada-maquina` | — |
| `supino-maquina` | alternativa `supino-smith` | — |
| `desenvolvimento-maquina` | status `liberado` · grupo `Ombros` · tipo `composto` · incremento `2.5` · requer `maquina` · alternativa `desenvolvimento-smith` | Encosto alto; empurrar sem arquear a lombar. |
| `desenvolvimento-smith` | requer `maquina` | — |
| `elevacao-lateral-polia` | status `liberado` · alternativa `elevacao-lateral-maquina` | — |
| `rosca-polia` | status `liberado` · alternativa `rosca-corda` | — |
| `triceps-polia` | alternativa `triceps-corda` | — |
| `prancha` | status `liberado` · grupo `Abdômen` · tipo `core` · alternativa `prancha-inclinada` | Antebraços e pontas dos pés no chão, quadril alinhado com o tronco, sem deixar a lombar cair. Se ainda não der, faça a prancha inclinada. |
| `dead-bug` | status `liberado` · alternativa `prancha` | — |

#### Saem (`status: 'fora'`)

| id | Nome atual | Conta como |
|---|---|---|
| `stiff-halteres` | Stiff com halteres | `stiff-smith` |
| `stiff-barra` | Stiff com barra ou kettlebell | `stiff-smith` |
| `supino-halteres` | Supino com halteres | `supino-smith` |
| `desenvolvimento-sentada` | Desenvolvimento sentada | `desenvolvimento-maquina` |
| `elevacao-lateral` | Elevação lateral | `elevacao-lateral-polia` |
| `rosca` | Rosca direta ou alternada | `rosca-polia` |
| `triceps-frances` | Tríceps francês com halter, sentada | `triceps-corda` |
| `remada-halteres-apoiada` | Remada com halteres, peito apoiado | `remada-maquina` |
| `panturrilha-halter` | Panturrilha sentada com halter | `panturrilha-smith` |
| `pallof` | Pallof press | `prancha` |
| `pallof-elastico` | Pallof com elástico | `prancha` |

A carga do desenvolvimento dela está guardada em `desenvolvimento-sentada`, que podia ser feito na máquina ou com halteres. Não copie essa carga para `desenvolvimento-maquina`: no primeiro treino ela acerta a carga na máquina.

#### Treinos

Corpo inteiro (1 a 3 dias):

| Ordem | Treino A (`inteiro-a`) | Treino B (`inteiro-b`) | Treino C (`inteiro-c`) |
|---|---|---|---|
| 1 | Agachamento no smith 3×10–12 | Stiff no smith 3×10–12 | Agachamento no smith 3×10–12 |
| 2 | Elevação pélvica 3×10–12 | Mesa ou cadeira flexora 3×12–15 | Glúteo na polia ou na máquina 3×12–15 por lado |
| 3 | Supino na máquina 3×10–12 | Remada baixa 3×10–12 | Supino no smith 3×10–12 |
| 4 | Puxada frente 3×10–12 | Desenvolvimento na máquina 3×10–12 | Remada na máquina 3×10–12 |
| 5 | Cadeira abdutora 2×12–15 | Cadeira extensora 2×12–15 | Cadeira adutora 2×12–15 |
| 6 | Tríceps na polia alta, barra 2×12–15 | Rosca na polia baixa, barra 2×12–15 | Elevação lateral na polia baixa, um braço 2×12–15 por lado |
| 7 | Prancha inclinada 2×20–30 s | Prancha 2×20–30 s | Abdominal na máquina 2×12–15 |

Inferior e superior (4 a 6 dias). "(só com 4 dias)" é a linha `so4`:

| Ordem | Inferior A (`inferior-a`) | Superior A (`superior-a`) | Inferior B (`inferior-b`) | Superior B (`superior-b`) |
|---|---|---|---|---|
| 1 | Agachamento no smith 3×10–12 | Puxada frente 3×10–12 | Stiff no smith 3×10–12 | Remada na máquina 3×10–12 |
| 2 | Cadeira extensora 2×12–15 | Supino na máquina 3×10–12 | Agachamento no smith 3×10–12 | Supino no smith 3×10–12 |
| 3 | Elevação pélvica 3×10–12 | Remada baixa 3×10–12 | Mesa ou cadeira flexora 2×12–15 | Puxada frente 3×10–12 |
| 4 | Cadeira abdutora 2×12–15 | Desenvolvimento na máquina 3×10–12 | Glúteo na polia ou na máquina 2×12–15 por lado | Face pull na polia alta, corda 2×12–15 |
| 5 | Panturrilha sentada ou no aparelho 2×12–15 | Rosca na polia baixa, barra 2×12–15 | Cadeira adutora 2×12–15 | Tríceps na polia alta, barra 2×12–15 |
| 6 | Prancha inclinada 2×20–30 s (só com 4 dias) | Elevação lateral na polia baixa, um braço 2×12–15 por lado (só com 4 dias) | Prancha 2×20–30 s (só com 4 dias) | Abdominal na máquina 2×12–15 (só com 4 dias) |

Cardio + core (5 e 6 dias):

| Ordem | Cardio + core (`cardio-core`) |
|---|---|
| 1 | Prancha inclinada 2×20–30 s |
| 2 | Dead bug no colchonete 2×8–12 por lado |
| 3 | Abdominal na máquina 2×12–15 |

Os compostos também continuam nas mesmas posições, então as séries a mais da Consolidação (2 primeiros compostos) caem nos mesmos lugares.

### Ciclo ativo

Os treinos do ciclo são montados quando o ciclo é criado. Sem migração, a troca só apareceria no próximo ciclo. Ao carregar o estado, para o ciclo ativo de cada perfil:

- Remonte `ciclo.treinos` com o gerador (mesmos dias por semana e mesma fase). Os ids e as letras dos treinos não mudam, porque a sequência é a mesma. Mantenha `proximo`, `sessoes` e `extras`.
- Um dia a mais ainda não feito pode ser remontado do mesmo jeito. Um treino em andamento (`sessaoEmAndamento`) fica como está e termina normalmente.
- Marque a migração no estado, para ela rodar uma vez só.

### Testes da Parte B

1. Toda linha e todo `semana5` dos dois `modelos.js` apontam para um exercício `liberado`.
2. Toda `alternativa` aponta para um exercício `liberado` ou `alternativa`.
3. Nenhum exercício `liberado` ou `alternativa` tem `halter` ou `barra` em `requer`.
4. Nenhuma linha usa `pallof`, `prancha-lateral`, `triceps-frances`, `triceps-testa` ou `supino-inclinado-maquina`.
5. Todo `contaComo` aponta para um exercício que existe e não está `fora`.
6. O gerador, para 1 a 6 dias e as 4 fases, monta exatamente as tabelas acima nos dois planos: a Adaptação com 2 séries em tudo, as trocas do `semana5` a partir da Construção, os compostos nas mesmas posições de antes.
7. Um estado antigo carregado com a migração: o ciclo ativo fica com os exercícios novos, o histórico e as cargas antigas continuam lá, e a aba Exercícios mostra os que saíram com o nome antigo.

---

## Documentação

### `docs/treino-hipertrofia-bruno.md`

- **Em todo o documento:** referências a semanas fixas passam para o nome da fase. "Semana 1" → Readaptação; "semana 5" e "semanas 5 a 8" → Construção; "semana 9" e "semanas 9 a 12" → Hipertrofia; "semana 13" → semana de alívio. Isso inclui os tiros na esteira e a corrida, que entram na Construção.
- **Regras do plano > Exercícios:** refaça a tabela a partir do banco novo (Exercício, Grupo, Entra na, Alternativa, Como fazer). "Entra na" é Readaptação, ou Construção para quem só aparece pelo `semana5` (búlgaro no smith, supino no smith, barra fixa assistida). No parágrafo de cima, acrescente: "Só máquinas, smith e polia, sem halter nem barra livre; o smith conta como máquina."
- **Aquecimento:** no exemplo, troque "supino reto com halteres" por "supino na máquina". Em "Casos especiais", tire o caso do búlgaro com o peso do corpo e troque "exercício que entra na semana 5" por "exercício que entra na Construção". A tabela "Onde aquecer" fica assim:

| Treino | Inferior | Superior |
|---|---|---|
| Corpo inteiro A | Agachamento no smith | Supino na máquina |
| Corpo inteiro B | Stiff no smith | Desenvolvimento na máquina |
| Corpo inteiro C | Agachamento no smith (búlgaro no smith na Construção) | Supino inclinado no smith |
| Treino único (1 dia) | Agachamento no smith | Supino na máquina |
| Inferior A | Agachamento no smith | — |
| Inferior B | Leg press 45° | — |
| Superior A | — | Supino na máquina (supino no smith na Construção) |
| Superior B | — | Supino inclinado no smith |
| Empurrar A | — | Supino na máquina (supino no smith na Construção) |
| Puxar A | — | Puxada frente |
| Pernas A | Agachamento no smith | — |
| Empurrar B | — | Supino na máquina |
| Puxar B | — | Puxada frente (barra fixa assistida na Construção) |
| Pernas B | Agachamento no smith (búlgaro no smith na Construção) | — |

- **Progressão de carga:** os quatro principais que podem ir para 6–10 repetições na Hipertrofia passam a ser agachamento no smith, supino no smith, stiff no smith e remada baixa.
- **Opções por dias na semana:** "3 dias nas semanas 1 a 4, 4 dias nas semanas 5 a 8 e 4 ou 5 dias da semana 9 em diante" vira "3 dias na Readaptação, 4 na Construção e 4 ou 5 na Hipertrofia". Na coluna "Quando usar", o mesmo.
- **Sessões:** troque as três tabelas e as linhas de 1 e 2 dias pelas da Parte B. Nas tabelas de 4 a 6 dias, o `.md` mostrava a versão da Construção; agora mostre o exercício da Readaptação com a troca entre parênteses, como acima.
- **Primeiras 12 semanas:** troque a seção inteira por esta:

> ## Fases
>
> A fase não tem duração fixa. Ela termina quando você cumpre os critérios de prontidão, que o site calcula com o que já registra. O tempo mínimo vem do plano, e não de uma escolha.
>
> | Critério | Readaptação → Construção | Construção → Hipertrofia |
> |---|---|---|
> | Tempo mínimo na fase | 3 semanas | 4 semanas |
> | Prática | Cada exercício feito 3 vezes ou mais (a alternativa conta) | Igual, incluindo os que entram na Construção |
> | Cargas | Em 80% dos exercícios, nenhuma série abaixo da faixa nas 2 últimas vezes | Carga ou repetições subiram em 2 de cada 3 exercícios, e nenhum teve a carga baixada nas últimas 2 semanas |
> | Dor articular | Nenhuma marcada nas últimas 2 semanas | Igual |
> | Constância | 80% ou mais nas 2 últimas semanas | Igual |
>
> - **Hipertrofia → semana de alívio:** depois de 3 semanas, quando aparecer cansaço (2 exercícios com a carga baixada ou dor articular nas últimas 2 semanas). Se não aparecer, ao completar 6 semanas.
> - **Semana de alívio → Construção:** depois de 1 semana, com medidas e bioimpedância.
> - **Mais de 2 semanas sem treinar:** volta pela Readaptação, com mínimo de 2 semanas e 2 vezes cada exercício.
> - **Fase travada:** 2 semanas depois do mínimo, o site mostra o que falta. Cargas paradas pedem rever sono, proteína e comida; constância baixa pede planejar menos dias; dor que volta pede avaliação.
>
> Por quê: tendões se adaptam mais devagar que o músculo, então o tempo mínimo não encurta com mais dias na semana (Mersmann 2021). Em quem não treinava, a carga do agachamento parou de variar entre a 3ª e a 4ª sessão (Silva-Batista 2011). A semana de alívio costuma vir a cada 4 a 6 semanas, planejada ou quando bate o cansaço (Bell 2023, Rogerson 2024).
>
> ### Fase 1 · Readaptação (mínimo de 3 semanas)
>
> Foco: técnica e hábito.
>
> - **Musculação:** 3 dias de corpo inteiro; 2 séries, esforço 7 de 10; na 1ª semana, 1 a 2 séries leves.
> - **Dieta e cardio:** medir cintura e bioimpedância; comer na manutenção; cardio de 120 a 150 min por semana começa aqui.
> - **Na passagem:** cintura medida, porque ela decide a dieta da Construção.
>
> ### Fase 2 · Construção (mínimo de 4 semanas)
>
> Foco: volume e cargas.
>
> - **Musculação:** 4 dias (inferior e superior); 3 séries, esforço 8 de 10; entram a barra fixa assistida, o búlgaro no smith e o supino no smith.
> - **Dieta e cardio:** ganho de +0,2 a 0,4 kg por semana ou definição de −0,3 a 0,5 kg por semana; cardio de 150 min por semana, com os tiros de 1 minuto.
> - **Na passagem:** bioimpedância, que decide a dieta e se dá para passar para 5 dias.
>
> ### Fase 3 · Hipertrofia (de 3 a 6 semanas)
>
> Foco: volume alto e esforço.
>
> - **Musculação:** 4 ou 5 dias, 3 a 4 séries; esforço 8–9 (1 a 2 sobrando); 12 a 16 séries por músculo.
> - **Dieta e cardio:** dieta escolhida na passagem anterior; proteína em cerca de 1,6 g/kg; cardio de 150 min por semana.
> - **Depois:** semana de alívio com as mesmas cargas e metade das séries, medidas e nova rodada pela Construção.

- **Fontes:** acrescente Mersmann et al. 2021 (Frontiers in Physiology), Silva-Batista et al. 2011 (Motriz), Bell et al. 2023 (Sports Medicine – Open) e Rogerson et al. 2024 (Sports Medicine – Open).

A Talita não tem `.md` do plano no projeto. Não precisa criar.

### `CLAUDE.md`

- No lugar de "fase pela semana do ciclo": a fase termina por prontidão (tempo mínimo, prática, cargas, dor e constância), com os números no `regras.js` de cada plano. Não existe mais escolha de semanas. Detalhes em `docs/fases-e-maquinas.md`.
- No lugar de "exercícios por semana de entrada": alguns exercícios só entram na Construção (`semana5` no código).
- Regra nova: só máquinas, smith e polia (mais peso do corpo, caneleira e elástico); nada de halter nem barra livre. Exercício que sai fica com `status: 'fora'` e `contaComo`, e nenhum id é reaproveitado.

## Checklist final

- [ ] Testes da Parte A e da Parte B passando.
- [ ] Teste de referência da unificação atualizado com os treinos novos, conferidos contra as tabelas deste documento.
- [ ] Migração testada com um estado antigo de cada perfil.
- [ ] Cache do `sw.js` com versão nova.
- [ ] `docs/treino-hipertrofia-bruno.md` e `CLAUDE.md` atualizados.
- [ ] Conferido no navegador, no tamanho de celular: Início com o card da fase, Novo ciclo sem as semanas, Ciclo com a semana da fase e um treino de cada perfil com os exercícios novos.
