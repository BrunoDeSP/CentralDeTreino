# Treino de 5 dias, troca livre de exercício e nomes da polia

Documento para o Claude Code aplicar no CentralDeTreino. Coloque em `docs/treino-5-dias.md`. São três mudanças:

- **Parte A: treino novo de 5 dias do Bruno,** com pesos livres nos superiores. O plano da Talita e as opções de 1 a 4 e de 6 dias do Bruno continuam iguais.
- **Parte B: troca livre de exercício.** No meio do treino, dá para trocar qualquer exercício por outro do banco, inclusive um que não está mais no plano. Nenhum exercício do Bruno sai do banco.
- **Parte C: nomes da polia.** Os exercícios de polia ganham nomes que dizem qual variação é.

> **Depois deste documento:** o critério de prática saiu da prontidão (ver o aviso no alto de `docs/fases-e-maquinas.md`), e com ele o motivo de não remontar o ciclo ativo. Hoje, quando o plano muda, o Início e a tela Ciclo oferecem **"Atualizar treinos do ciclo"**, que remonta os treinos do ciclo em andamento sem mexer no histórico, nas cargas nem na fase. Onde este documento fala em prática — "Ciclo ativo", na Parte A, e a Prontidão da Parte B —, o que vale é isto.

## Como trabalhar

1. Crie uma branch, por exemplo `treino-5-dias`.
2. Leia antes: `CLAUDE.md`, `docs/treino-hipertrofia-bruno.md`, `docs/fases-e-maquinas.md`, `js/planos/bruno/` e `js/planos/talita/` (`exercicios.js`, `modelos.js`, `regras.js`), `js/treino/gerador.js` e a tela do treino (`hoje.js` ou a que mostra a troca pela alternativa). Os nomes de funções podem ter mudado. O que vale é a intenção.
3. **A carga fica guardada pelo id do exercício.** Exercício que volta usa o mesmo id de antes, para o histórico voltar junto. Exercício novo ganha id novo. Trocar o nome não troca o id. Nunca reaproveite um id para outro exercício.
4. Não mude o que este documento não pede. Se achar algo estranho, anote no fim do trabalho.
5. Ao terminar: rode os testes, atualize o teste de referência (mudam a opção de 5 dias do Bruno e os nomes da polia nos dois planos), suba a versão do cache no `sw.js` e atualize a documentação (última seção).

---

## Parte A: treino de 5 dias

O que muda:

- **Divisão nova de 5 dias:** Empurrar · Puxar · Pernas · Superior · Inferior (push, pull e legs, depois upper e lower). Ela substitui Superior A · Inferior A · Empurrar B · Puxar B · Pernas B, só na opção de 5 dias.
- **Pesos livres nos superiores.** Os inferiores continuam com máquinas e smith.
- **Volume:** 15 a 20 séries por semana em peito, costas, ombro lateral, bíceps, tríceps, quadríceps, posterior de coxa e glúteo. Panturrilha e abdômen ficam com 10. O ombro posterior fica com 8, por escolha (ver "Contagem de séries").
- **Sem exercícios repetidos no mesmo treino:** nenhum treino tem dois exercícios que fazem praticamente a mesma coisa, como supino reto e supino inclinado.

### A semana

A divisão foi pensada para segunda a quarta, sexta e sábado. O app continua sem dias fixos: a sequência roda, e o treino perdido é o próximo.

| Dia | Treino | Cardio depois |
|---|---|---|
| Segunda | Empurrar | Tiros na esteira (o protocolo do plano) |
| Terça | Puxar | 20–25 min de caminhada inclinada, moderado. Véspera de pernas: sem tiros |
| Quarta | Pernas | 10 min leve ou nenhum |
| Quinta | Descanso | Corrida contínua opcional, 30–40 min em ritmo de conversa |
| Sexta | Superior | 20–25 min de caminhada inclinada, moderado. Véspera de pernas: sem tiros |
| Sábado | Inferior | 10 min leve ou nenhum |
| Domingo | Descanso | — |

Por que essa divisão:

- **Frequência:** peito na segunda e na sexta, costas na terça e na sexta, pernas na quarta e no sábado. São 3 a 4 dias entre um treino e outro do mesmo músculo. O ombro lateral e o tríceps aparecem 3 vezes (segunda, terça e sexta).
- **Sem repetir movimento:** cada treino tem no máximo um supino, um crucifixo, uma puxada vertical, uma remada, um desenvolvimento e um tríceps.
- **Corrida:** os tiros ficam na segunda, que não é dia de pernas nem véspera. A corrida de quinta cai no dia seguinte às pernas, então é em ritmo leve; se as pernas estiverem pesadas, ela vira caminhada inclinada.
- **Se a rotina mudar:** Pernas e Inferior nunca ficam lado a lado na sequência. Os tiros continuam fora do dia de pernas e da véspera.

### Treinos (fase de Hipertrofia)

Na Hipertrofia, o gerador tem que montar exatamente estas tabelas. As outras fases estão em "Séries por fase". Os nomes já são os da Parte C. A alternativa é a do banco; ela aparece aqui só para conferência, e nenhuma está no mesmo treino do exercício.

#### Empurrar (`cinco-empurrar`)

| Ordem | Exercício | Séries | Alternativa |
|---|---|---|---|
| 1 | Supino reto com barra | 4×6–10 | Supino no smith |
| 2 | Desenvolvimento com halteres sentado | 3×8–12 | Desenvolvimento na máquina |
| 3 | Crucifixo na polia média | 4×10–15 | Crucifixo na máquina |
| 4 | Elevação lateral com halteres | 4×12–15 | Elevação lateral na polia baixa, um braço |
| 5 | Tríceps na polia alta, barra | 4×10–15 | Tríceps na polia alta, corda |
| 6 | Crucifixo inverso na máquina | 4×12–15 | Face pull na polia alta, corda |
| 7 | Prancha | 3×30–45 s | A do banco |

Cardio: tiros na esteira.

#### Puxar (`cinco-puxar`)

| Ordem | Exercício | Séries | Alternativa |
|---|---|---|---|
| 1 | Barra fixa assistida | 4×8–12 | Puxada frente |
| 2 | Remada curvada com barra | 4×6–10 | Remada baixa |
| 3 | Rosca direta com barra | 4×10–15 | Rosca na polia baixa, barra |
| 4 | Tríceps acima da cabeça na polia, corda | 3×10–15 | Tríceps na polia alta, corda |
| 5 | Elevação lateral na polia baixa, um braço | 4×12–15 | Elevação lateral na máquina |
| 6 | Rosca martelo | 3×10–15 | Rosca martelo na polia baixa, corda |
| 7 | Abdominal na máquina | 3×10–15 | Abdominal ajoelhado na polia alta, corda |

Cardio: 20–25 min de caminhada inclinada, moderado.

A rosca martelo não repete a rosca direta: com a pegada neutra, ela puxa mais o braquial e o antebraço. O tríceps fica entre as duas roscas para o bíceps descansar.

#### Pernas (`cinco-pernas`)

| Ordem | Exercício | Séries | Alternativa |
|---|---|---|---|
| 1 | Agachamento no smith | 4×6–10 | Hack machine |
| 2 | Stiff no smith | 4×6–10 | Pull-through na polia baixa, corda |
| 3 | Elevação pélvica | 3×8–12 | Coice de glúteo na polia baixa, tornozeleira |
| 4 | Cadeira extensora | 3×10–15 | Leg press com pés mais baixos |
| 5 | Mesa flexora | 4×10–15 | Cadeira flexora |
| 6 | Panturrilha em pé | 5×10–15 | Panturrilha no leg press |

Cardio: 10 min leve ou nenhum.

#### Superior (`cinco-superior`)

| Ordem | Exercício | Séries | Alternativa |
|---|---|---|---|
| 1 | Supino inclinado com halteres | 4×8–12 | Supino inclinado no smith |
| 2 | Remada unilateral com halter | 4×8–12 por lado | Remada na polia média, um braço |
| 3 | Puxada frente | 4×8–12 | Barra fixa assistida |
| 4 | Desenvolvimento com barra, sentado | 3×8–12 | Desenvolvimento no smith, sentado |
| 5 | Crucifixo com halteres | 3×10–15 | Crucifixo na máquina |
| 6 | Elevação lateral com halteres | 4×12–15 | Elevação lateral na polia baixa, um braço |
| 7 | Tríceps na polia alta, corda | 4×10–15 | Tríceps na polia alta, barra |

Cardio: 20–25 min de caminhada inclinada, moderado.

#### Inferior (`cinco-inferior`)

| Ordem | Exercício | Séries | Alternativa |
|---|---|---|---|
| 1 | Búlgaro no smith | 4×8–12 por perna | Leg press unilateral |
| 2 | Hack machine | 4×8–12 | Leg press 45° |
| 3 | Elevação pélvica | 4×8–12 | Coice de glúteo na polia baixa, tornozeleira |
| 4 | Cadeira flexora | 4×10–15 | Mesa flexora |
| 5 | Panturrilha sentada | 5×12–15 | Panturrilha em pé |
| 6 | Abdominal na máquina | 4×10–15 | Abdominal ajoelhado na polia alta, corda |

Cardio: 10 min leve ou nenhum.

#### O que mudou nos inferiores

Pernas e Inferior usam os mesmos exercícios do Inferior A e do Pernas B de antes, com três ajustes:

- O hack machine saiu do dia de Pernas, porque repetia o agachamento no smith no mesmo treino. Ele fica só no Inferior.
- A elevação pélvica entrou no dia de Pernas, para o glúteo e o posterior chegarem a 15.
- A cadeira extensora ficou só no dia de Pernas. A prancha foi para o Empurrar, e o abdominal na máquina entrou no Puxar e no Inferior.

Cada treino tem entre 23 e 26 séries: cerca de 1 hora de musculação, ou 1h30 com aquecimento e cardio.

### Contagem de séries

Regra: a série conta 1 no músculo principal do exercício e 0,5 em cada secundário.

| Exercício | Conta 1 em | Conta 0,5 em |
|---|---|---|
| Supino reto e inclinado | Peito | Tríceps |
| Crucifixos | Peito | — |
| Desenvolvimentos | Ombro anterior (sem meta) | Ombro lateral e tríceps |
| Barra fixa e puxada | Costas | Bíceps |
| Remadas | Costas | Bíceps e ombro posterior |
| Elevação lateral | Ombro lateral | — |
| Face pull e crucifixo inverso | Ombro posterior | — |
| Roscas | Bíceps | — |
| Tríceps na polia (todas as variações) | Tríceps | — |
| Agachamento, hack e búlgaro | Quadríceps | Glúteo |
| Stiff | Posterior de coxa | Glúteo |
| Elevação pélvica | Glúteo | Posterior de coxa |
| Mesa e cadeira flexora | Posterior de coxa | — |
| Cadeira extensora | Quadríceps | — |
| Panturrilhas | Panturrilha | — |
| Abdominal e prancha | Abdômen | — |

Totais da semana, na Hipertrofia:

| Músculo | De onde vem | Total | Meta |
|---|---|---|---|
| Peito | Supino reto 4 + crucifixo na polia 4 + supino inclinado 4 + crucifixo com halteres 3 | 15 | 15–20 |
| Costas | Barra fixa 4 + remada curvada 4 + remada unilateral 4 + puxada 4 | 16 | 15–20 |
| Ombro lateral | Elevação lateral 4 + 4 + 4 + desenvolvimentos (3 + 3) × 0,5 | 15 | 15–20 |
| Bíceps | Rosca direta 4 + rosca martelo 3 + barra fixa, remadas e puxada (16) × 0,5 | 15 | 15–20 |
| Tríceps | Polia alta com barra 4 + polia alta com corda 4 + acima da cabeça 3 + supinos (8) e desenvolvimentos (6) × 0,5 | 18 | 15–20 |
| Ombro posterior | Crucifixo inverso 4 + remadas (8) × 0,5 | 8 | 10–14; fica abaixo por escolha, porque o face pull virou tríceps |
| Quadríceps | Agachamento 4 + extensora 3 + búlgaro 4 + hack 4 | 15 | 15–20 |
| Posterior de coxa | Stiff 4 + mesa flexora 4 + cadeira flexora 4 + elevação pélvica (7) × 0,5 | 15,5 | 15–20 |
| Glúteo | Elevação pélvica 3 + 4 + agachamento, stiff, búlgaro e hack (16) × 0,5 | 15 | 15–20 |
| Panturrilha | Em pé 5 + sentada 5 | 10 | 10–14 |
| Abdômen | Prancha 3 + abdominal na máquina 3 + 4 | 10 | 10–14 |

O ombro anterior não tem meta: só os supinos e os desenvolvimentos já somam cerca de 10 séries.

### Séries por fase

- **Hipertrofia:** exatamente as tabelas acima.
- **Construção:** os 3 primeiros compostos de cada treino com 1 série a menos, como nas outras opções. **Readaptação:** 2 séries em tudo. **Semana de alívio:** metade das séries.
- Se o gerador hoje soma as séries da Hipertrofia de outro jeito, ajuste o `modelos.js` para que a Hipertrofia saia igual às tabelas. O que vale é o resultado na Hipertrofia.
- **Faixas:** na opção de 5 dias, os quatro principais que vão para 6–10 na Hipertrofia são supino reto com barra, remada curvada com barra, agachamento no smith e stiff no smith. Acrescente `supino-barra` e `remada-curvada-barra` à lista dos principais no `regras.js`, sem tirar os que já estão, porque eles valem nas outras opções. Nas outras fases, esses quatro ficam com 8–12, como hoje.

### Exercícios que voltam

Esses exercícios saíram na troca para máquinas e voltam com o mesmo id, para a carga antiga reaparecer. Eles passam para `status: 'liberado'` e perdem o `contaComo`. As outras informações ficam como estão, menos o que a tabela muda.

| id | Nome | Alternativa | Mudança |
|---|---|---|---|
| `supino-barra` | Supino reto com barra | `supino-smith` | Dica: "Sempre com alguém por perto ou no rack com as travas na altura do peito; descer até a barra encostar na parte de baixo do peito." |
| `supino-inclinado-halteres` | Supino inclinado com halteres | `supino-inclinado-smith` | — |
| `crucifixo-halteres` | Crucifixo com halteres | `crucifixo-maquina` | — |
| `remada-unilateral` | Remada unilateral com halter | `remada-unilateral-polia` | — |
| `desenvolvimento-halteres` | Desenvolvimento com halteres sentado | `desenvolvimento-maquina` | — |
| `elevacao-lateral` | Elevação lateral com halteres | `elevacao-lateral-polia` | Nome novo (antes, "Elevação lateral") |
| `rosca-direta` | Rosca direta com barra | `rosca-polia` | Nome novo (antes, "Rosca direta") |
| `rosca-martelo` | Rosca martelo | `rosca-corda` | — |

Não copie carga das versões de máquina para esses ids. Se o id não tiver carga guardada, o primeiro treino acerta a carga pelo esforço, como em qualquer exercício novo.

### Exercícios novos

| id | Nome | Grupo | Região | Tipo | Incremento | Requer | Status | Alternativa | Por lado | Dica |
|---|---|---|---|---|---|---|---|---|---|---|
| `remada-curvada-barra` | Remada curvada com barra | Costas | superiores | composto | 2.5 | barra | liberado | remada baixa (id atual) | não | Tronco inclinado uns 45°, joelhos levemente dobrados e coluna neutra; puxar a barra em direção ao umbigo, com os cotovelos perto do corpo. Se a lombar cansar antes das costas, troque pela remada baixa. |
| `desenvolvimento-barra` | Desenvolvimento com barra, sentado | Ombros | superiores | composto | 2.5 | barra | liberado | `desenvolvimento-smith` | não | Banco com encosto alto; a barra sai da altura do queixo e sobe até os braços quase esticarem, sem arquear a lombar. |
| `triceps-acima-cabeca-polia` | Tríceps acima da cabeça na polia, corda | Tríceps | superiores | isolado | 2.5 | polia | liberado | `triceps-corda` | não | De costas para a polia baixa ou média, corda atrás da cabeça e cotovelos apontando para a frente, parados; esticar os braços e voltar devagar até sentir o tríceps alongar. |

### Mudanças nos que ficam

| Exercício | Campos |
|---|---|
| `crucifixo-polia` | status `liberado` (era alternativa) · alternativa `crucifixo-maquina` |
| Abdominal na máquina | status `liberado` · alternativa: abdominal na polia. Se o banco do Bruno não tiver esse exercício, crie `abdominal-maquina` (grupo e região iguais aos do abdominal na polia, tipo core, requer `maquina`), com a dica: "Pés encaixados e mãos nas alças; enrolar o tronco para baixo contraindo o abdômen, sem puxar com os braços, e voltar devagar." |
| Abdominal na polia | Continua `liberado`, porque as outras opções usam. Nos treinos de 5 dias, ele é só a alternativa do abdominal na máquina. |
| Lista dos principais (`regras.js`) | Entram `supino-barra` e `remada-curvada-barra` |

O abdominal na máquina entra no lugar do abdominal na polia, e não junto, porque os dois fazem a mesma coisa. Na máquina, a carga se ajusta como em qualquer exercício, então a progressão do app funciona igual.

### Regra de máquinas

A regra "só máquinas, smith e polia" continua para os treinos da Talita e para as opções de 1 a 4 e de 6 dias do Bruno. Os treinos de 5 dias do Bruno podem usar halter e barra. O banco do Bruno pode ter exercícios com halter e barra (ver Parte B).

### Ciclo ativo

- Na época deste documento: não remonte o ciclo ativo; os treinos novos entram no próximo ciclo de 5 dias que for criado. O motivo era a prática da prontidão, que olhava os exercícios do ciclo ativo e seria zerada pela troca.
- **Depois:** a prática saiu dos critérios, e o ciclo ativo passou a poder ser atualizado pelo botão "Atualizar treinos do ciclo", no Início e na tela Ciclo.
- As Partes B e C não mexem nos treinos do ciclo e valem já.

---

## Parte B: troca livre de exercício

O Bruno quer poder trocar qualquer exercício no meio da semana, inclusive por um que não está mais no plano. Por exemplo: fazer o supino na máquina no lugar do supino reto com barra.

### No treino

- Cada exercício ganha "Trocar por outro", ao lado da troca pela alternativa, que continua como está.
- A lista mostra primeiro a alternativa, depois os exercícios do banco com o mesmo Grupo e, por último, os outros da mesma Região. Ficam de fora os que já estão no treino do dia e os com status `fora`.
- A troca vale só para aquela sessão. Na próxima vez, o treino volta com o exercício do plano.
- Séries e faixa de repetições continuam as da linha do plano.
- A carga fica no id do exercício feito, e a recomendação de carga vem do histórico dele, como já acontece com a alternativa.
- **Prontidão:** a troca conta como a alternativa. O registro guarda a linha do plano no campo `base`; as cargas ficam no exercício feito. (A prática saiu dos critérios depois deste documento.)
- A tela é a mesma para os dois perfis, então a troca vale para a Talita também. O banco dela não muda.

### No banco do Bruno

- **Nenhum exercício sai do banco.** Um exercício que deixa de estar num treino continua com o status que tem, para aparecer na troca. Os de máquina que não estão nos treinos de 5 dias (supino na máquina, supino no smith e os outros) ficam como estão hoje.
- Os que estão `fora` desde a troca para máquinas passam para `status: 'alternativa'`, para aparecerem na lista: `agachamento-goblet`, `agachamento-livre`, `stiff`, `agachamento-bulgaro`, `afundo-smith`, `supino-halteres`, `triceps-frances`, `triceps-testa`, `pallof` e `prancha-lateral`. Mantenha o `contaComo` deles, que continua valendo para o histórico. Os outros da lista de saída voltam como `liberado` (ver "Exercícios que voltam").
- A exceção é o `supino-inclinado-maquina`: a academia não tem o aparelho, então ele continua `fora`.

---

## Parte C: nomes da polia

Hoje alguns nomes não dizem qual variação é, como "Tríceps na polia" e "Tríceps na polia com corda". A regra nova: o nome de um exercício de polia diz a posição da polia (alta, média ou baixa), o acessório quando há mais de uma opção (barra, corda, tornozeleira) e "um braço" quando é unilateral. Só o nome muda: o id fica, e a carga e o histórico continuam.

| id (ou nome atual, quando o id não está aqui) | Nome atual | Nome novo |
|---|---|---|
| `triceps-polia` | Tríceps na polia | Tríceps na polia alta, barra |
| `triceps-corda` | Tríceps na polia com corda | Tríceps na polia alta, corda |
| `triceps-acima-cabeca-polia` (novo) | — | Tríceps acima da cabeça na polia, corda |
| `rosca-polia` | Rosca na polia / Rosca na polia baixa | Rosca na polia baixa, barra |
| `rosca-corda` | Rosca com corda na polia | Rosca martelo na polia baixa, corda |
| `elevacao-lateral-polia` | Elevação lateral na polia | Elevação lateral na polia baixa, um braço |
| `crucifixo-polia` | Crucifixo na polia | Crucifixo na polia média |
| `crossover-baixo` | Crossover de baixo para cima | Crucifixo na polia baixa, de baixo para cima |
| `remada-unilateral-polia` | Remada unilateral na polia | Remada na polia média, um braço |
| `pull-through` | Pull-through | Pull-through na polia baixa, corda |
| Face pull | Face pull / Face pull na polia | Face pull na polia alta, corda |
| Abdominal na polia | Abdominal na polia | Abdominal ajoelhado na polia alta, corda |
| Glúteo na polia | Glúteo na polia | Coice de glúteo na polia baixa, tornozeleira |

- Vale para os dois bancos, onde o exercício existir. O "Glúteo na polia ou na máquina" da Talita fica como está, porque cobre dois aparelhos.
- `elevacao-lateral-polia` passa a ter "por lado" nos dois bancos (na Talita já tem).
- Puxada frente e remada baixa já têm nome claro e ficam como estão.
- Atualize os nomes também nas dicas, nos textos da interface e nos docs.

---

## Testes

1. Gerador, Bruno, 5 dias, Hipertrofia: monta exatamente as 5 tabelas da Parte A, na ordem Empurrar · Puxar · Pernas · Superior · Inferior.
2. Mesmo caso na Construção: os 3 primeiros compostos de cada treino com 1 série a menos. Na Readaptação, 2 séries em tudo.
3. Volume: com a tabela de contagem (ela pode ficar no próprio teste), os treinos de 5 dias na Hipertrofia dão 15 a 20 séries em peito, costas, ombro lateral, bíceps, tríceps, quadríceps, posterior de coxa e glúteo; 10 a 14 em panturrilha e abdômen; e 8 ou mais no ombro posterior.
4. Nenhum treino de 5 dias tem, no mesmo treino, a alternativa de um dos seus exercícios.
5. Nas linhas dos treinos da Talita e das opções de 1 a 4 e de 6 dias do Bruno, nenhum exercício tem `halter` ou `barra` em `requer`. Isso substitui o teste 3 da Parte B do `fases-e-maquinas.md`.
6. Opções de 1 a 4 e de 6 dias do Bruno e todo o plano da Talita: iguais ao teste de referência de antes, a não ser pelos nomes da Parte C.
7. Exercícios que voltaram: `liberado`, sem `contaComo`, com o histórico antigo intacto.
8. Estado com ciclo ativo de 5 dias: o ciclo ativo continua com os treinos de antes, e um ciclo novo de 5 dias sai com os treinos novos.
9. Troca livre: no Empurrar, o supino reto com barra trocado pelo supino na máquina. A lista mostra o supino no smith primeiro (a alternativa), o supino na máquina aparece, e o crucifixo na polia média, que já está no treino, não. A carga fica no `supino-maquina`, o registro guarda `base: supino-barra`, e a sessão seguinte volta com o supino reto com barra.
10. Banco do Bruno: nenhum exercício `fora`, menos o `supino-inclinado-maquina`. Os dez da Parte B estão como `alternativa`.
11. Nomes: nenhum banco tem dois exercícios com o mesmo nome, e os nomes da tabela da Parte C estão aplicados.

## Documentação

### `docs/treino-hipertrofia-bruno.md`

- **Em todo o documento:** troque os nomes de polia pelos da Parte C.
- **Regras do plano > Exercícios:** acrescente os exercícios que voltam e os novos, com "Entra na" igual a "Treino de 5 dias". O parágrafo de cima fica: "Só máquinas, smith e polia, menos nos superiores do treino de 5 dias, que usam pesos livres; o smith conta como máquina. Nenhum exercício sai do banco: os que não estão no plano continuam disponíveis em 'Trocar por outro'."
- **Opções por dias na semana**, linha de 5 dias: Divisão "Empurrar, puxar e pernas + superior e inferior"; Sequência "Empurrar · Puxar · Pernas · Superior · Inferior"; Sessão "~1h30"; Cada músculo "2x por semana; ombro lateral e tríceps 3x"; Quando usar "Na Hipertrofia, se a recuperação estiver boa".
- **Sessões:** a seção de empurrar, puxar e pernas passa a ser só da opção de 6 dias. Crie a seção "Sessões da opção de 5 dias" com a semana, as 5 tabelas e a contagem de séries da Parte A.
- **Aquecimento, "Onde aquecer":** cinco linhas novas. Empurrar (5 dias): supino reto com barra. Puxar (5 dias): barra fixa assistida. Pernas (5 dias): agachamento no smith. Superior (5 dias): supino inclinado com halteres. Inferior (5 dias): búlgaro no smith.
- **Progressão de carga:** no treino de 5 dias, os principais que vão para 6–10 na Hipertrofia são supino reto com barra, remada curvada com barra, agachamento no smith e stiff no smith.
- **Fase 3 · Hipertrofia:** "12 a 16 séries por músculo" vira "12 a 16 séries por músculo; 15 a 20 com 5 dias".
- **Cardio na esteira:** acrescente a semana de 5 dias: tiros na segunda, depois do Empurrar, e corrida contínua opcional na quinta, em ritmo leve.

### `docs/fases-e-maquinas.md`

- Troque os nomes de polia pelos da Parte C e anote no topo que o teste 3 da Parte B foi substituído pelo teste 5 deste documento.

### `CLAUDE.md`

- **Pesos livres:** os treinos de 5 dias do Bruno usam pesos livres nos superiores; o resto segue só com máquinas, smith e polia.
- **Banco:** nenhum exercício do Bruno vai para `fora` por sair de um treino. `fora` só quando o aparelho não existe ou quando ele pedir.
- **Troca livre:** "Trocar por outro" lista o banco por grupo e região; a troca vale para a sessão, a carga fica no id feito e o registro guarda a linha do plano em `base`.
- **Nomes da polia:** posição da polia, acessório quando há mais de um e "um braço" quando é unilateral.
- Detalhes em `docs/treino-5-dias.md`.

## Checklist final

- [ ] Testes passando, incluindo volume, troca livre e nomes.
- [ ] Teste de referência atualizado, conferido contra as tabelas deste documento.
- [ ] Ciclo ativo intacto; ciclo novo de 5 dias com os treinos novos.
- [ ] Cache do `sw.js` com versão nova.
- [ ] `docs/treino-hipertrofia-bruno.md`, `docs/fases-e-maquinas.md` e `CLAUDE.md` atualizados.
- [ ] Conferido no navegador, no tamanho de celular: um ciclo novo de 5 dias na Hipertrofia, a troca do supino reto com barra pelo supino na máquina e os nomes novos da polia nos dois perfis.
