# Central de Treino

Site para acompanhar treinos e hábitos pelo celular. Você escolhe quantos
dias por semana quer treinar, o app monta a divisão e organiza a semana.
Durante o treino, o app mostra uma série por vez com a carga sugerida,
registra o que você fez e cuida da pausa. No Início ficam o botão do treino e
o rastreador de hábitos.

O mesmo site atende dois planos, um por perfil: emagrecimento e hipertrofia.

## Planos e perfis

O app funciona igual para os dois; o que muda é o plano. Na primeira abertura,
o celular pergunta **"Qual é o seu plano?"** e a resposta fica guardada nele.
No código, essa escolha se chama perfil.

- Os ciclos, o histórico, as cargas, os hábitos e a conexão com a planilha de
  cada perfil ficam em chaves separadas do `localStorage`
  (`central-de-treino:<perfil>`), então os dados de um não aparecem para o
  outro e cada um tem a própria planilha.
- Cada perfil tem o próprio banco de exercícios: os mesmos ids podem existir
  nos dois com dica, alternativa, status e degrau de carga diferentes.
- Para trocar: **Configurações → Perfil → Trocar de perfil**. Trocar não apaga
  nada, e o app recarrega para pegar o plano e as chaves do perfil novo.
- Num celular que já usava um dos dois sites antigos, os dados de antes dos
  perfis são movidos para o perfil escolhido na primeira abertura, depois de
  conferidos. A tela sugere o perfil pelo histórico de exercícios, mas quem
  escolhe é você.

## O que o app faz

- **Início:** a data, a semana atual com os dias de treino pintados e o
  contador da meta (ex.: 2/3), o botão "Começar treino" (ou "Criar ciclo",
  que monta o ciclo e já abre o primeiro treino) e os hábitos com o
  calendário do mês. Quando os treinos da semana do ciclo estão feitos, o
  botão vira "Adicionar treino" (ver Dias a mais, abaixo).
- **Configurações:** abertas pela engrenagem no canto do Início.
- **Rastreador de hábitos (Início):** um cartão por hábito com o calendário
  do mês, troca de mês e o contador da meta (vezes por semana ou por mês, você
  escolhe em cada um). O check no canto marca o dia de hoje, e tocar num dia
  do calendário marca um dia anterior. Os treinos entram sozinhos como um
  hábito, com meta própria, separada da programação do ciclo.
- **Ciclo e divisão:** você escolhe a fase do plano e de 1 a 6 dias por
  semana. A fase não tem duração escolhida: ela acaba quando os critérios de
  prontidão fecham (ver "Fases por prontidão"). Os exercícios ficam fixos
  durante o ciclo e os treinos andam em fila. A tela Ciclo mostra também a
  ordem dos dias a mais.
- **Cartão da fase (Início):** o caminho para a próxima fase, com os 4
  critérios marcados como cumpridos ou não, o que falta em cada um e o botão
  de montar o ciclo novo quando tudo fecha. Embaixo dele fica sempre
  **"Mudar de fase ou de dias por semana"**, que abre o Novo ciclo: dá para
  trocar de fase (inclusive antes da hora) e de dias por semana a qualquer
  momento, mesmo com um ciclo em andamento.
- **O plano mudou? Atualizar os treinos do ciclo:** os treinos ficam salvos no
  ciclo quando ele é montado, para não mudarem no meio do caminho. Quando o
  plano do app muda (um treino novo, outro exercício numa linha), o Início e a
  tela Ciclo mostram **"O plano de treinos mudou"** com o botão **Atualizar
  treinos do ciclo**: ele remonta os treinos do ciclo em andamento com o plano
  de hoje. O histórico, as cargas, a fase e a ordem do rodízio ficam como
  estão, e o treino em andamento termina como começou. Sem apertar o botão,
  o ciclo continua como está e o plano novo só entra no próximo ciclo.
- **Registrar treino feito fora (Início):** para o dia em que você treinou com
  outra pessoa ou em outra academia. Dá para escolher os exercícios, copiar um
  treino do ciclo ou só marcar o dia. Ver "Treino feito fora do app".
- **Ordem do rodízio, na mão:** na tela Ciclo, os treinos são cartões que
  arrastam pelo pegador (≡), de cima para baixo. A ordem da lista é a ordem
  em que eles se repetem. Mudar um de lugar nunca troca sozinho qual é o
  próximo: o selo "Próximo" segue o treino. Para furar a fila, a ficha do
  treino tem "Pôr o <treino> na frente da fila" — depois dele, a fila segue a
  ordem da lista. Sem dedo, as setas ↑ e ↓ movem o cartão com o pegador em
  foco.
- **Histórico que abre:** na tela Ciclo, cada treino concluído abre no toque
  e mostra o que foi feito naquele dia: exercício por exercício, com a carga
  e as repetições de cada série, o aviso de quem foi encerrado pelo joelho e
  o cardio no fim.
- **Treino em andamento:** o treino abre como uma lista do que vem pela
  frente, com um cartão fechado por exercício: número, o nome em corpo de
  título com a região treinada ao lado e, embaixo, quantas séries já saíram,
  a meta de cada uma e a carga. O cartão abre no toque e mostra
  uma série por vez, com carga e repetições já preenchidas (ajustáveis no + e
  − ou digitando) e o botão "Concluir série". O que explica o exercício (meta,
  carga sugerida, dica e aquecimento) fica atrás do botão "Detalhes". Tudo é
  salvo a cada toque: fechar o app no meio não perde nada.
- **Não precisa seguir a ordem:** abrir um exercício é começar ele, seja o
  primeiro da lista ou o último — o aparelho que estiver livre. Quando um
  exercício fecha, o cartão se recolhe, ganha o selo "Feito" e sobe para o
  alto da lista, logo depois do último que já tinha fechado: em cima fica o
  que já saiu, na ordem em que saiu, e embaixo o que falta, na ordem do
  plano. Desmarcar uma série devolve o exercício ao lugar dele no plano.
- **Mudar a ordem no meio do treino:** o botão "Mudar a ordem", no topo da
  lista, troca os cartões por linhas compactas que arrastam pelo pegador (≡),
  como na tela Ciclo. Só o que ainda falta se arrasta; o que já saiu fica em
  cima, na ordem em que você fez. A ordem nova vale para o resto do treino e
  é salva junto com ele, então fechar o app não a perde.
- **Meta do dia:** os lembretes do plano para o treino inteiro (quantos
  minutos aquecer e o esforço da fase) entram como o primeiro cartão da
  lista, fechado como os outros. A cabeça já traz o resumo
  ("Aquecer 5 min · Readaptação, esforço 7 de 10") e o texto completo abre no
  toque.
- **Cardio na mesma lista:** o cartão do cardio abre e fecha como os de
  exercício, com a meta do dia no resumo ("15 min · ritmo moderado"). Dentro
  dele, o aparelho é escolhido numa lista em pé, um por linha, e o "Como
  fazer" daquele aparelho abre no toque.
- **Pausa:** botão que dispara um cronômetro, com +15, −15 e pular. Rodando,
  uma barra atravessa o alto do rodapé e esvazia junto com o relógio, para
  dar para ver de longe quanto falta. Pode começar sozinho ao concluir a
  série, tocar um bipe, vibrar e manter a tela ligada (cada item liga e
  desliga em Configurações).
- **Progressão de carga:** guardada por exercício, vale para qualquer treino
  e ciclo. A tela Ciclo mostra a carga atual e a melhor marca de cada um.
- **Hábitos (aba):** criar, editar e excluir hábitos, com nome, meta e cor.
  Abaixo, 4 meses de cada hábito em quadradinhos, como no GitHub (cada coluna
  é uma semana, as linhas vão de segunda a domingo), com os dias feitos em
  verde e troca de mês.
- **Exercícios (aba):** o plano inteiro, separado em Inferiores, Superiores,
  Core e Cardio — não precisa ter feito o exercício para ele aparecer. Os que
  você já fez mostram a carga atual e quantas vezes; os que ainda não, a dose
  que o plano sugere (ex.: 3 × 8–12). As alternativas vêm marcadas: elas não
  entram nos treinos montados, só pela troca no dia. Quem saiu do plano
  continua na lista enquanto tiver histórico.
  A página de cada exercício tem o gráfico da evolução, quantas vezes você fez
  com cada carga e o histórico com as séries; sem nenhum treino ainda, ela
  mostra a dose, a dica de execução e a alternativa.
- **Cardio:** registrado no fim do treino (tipo e minutos). É opcional e não
  conta nas séries.
- **Configurações (engrenagem):** tempo de pausa, comportamento durante o
  treino, cópia na planilha e apagar os dados.

## Hábitos: incentivar sem destacar as falhas

- Os dias feitos ficam cheios, na cor do hábito. Os outros ficam neutros,
  sem X nem vermelho.
- Não existe contagem de dias seguidos: ela zera na primeira falha e
  desanima em hábitos que não são diários. O app só soma o que foi feito.
- No Início, as semanas com a meta batida ficam douradas (nas metas por mês,
  o mês inteiro), e os dias feitos continuam na cor do hábito. O dourado
  aparece só no Início.
- O resumo só mostra conquistas: em quantas semanas ou meses a meta foi batida.
- Quando a meta é batida, aparece o selo "Meta batida" e um aviso na hora.
- As semanas começam na segunda-feira.

## O plano dentro do app

Cada plano fica em `js/planos/<perfil>/`, com o banco de exercícios
(`exercicios.js`), os treinos por dias da semana (`modelos.js`), os tipos de
cardio (`regioes.js`) e o `regras.js`, que diz o que o motor faz diferente de
um plano para o outro. O motor em si (`js/treino/`) é o mesmo para os dois, e
`js/dados/` só reexporta o plano do perfil ativo.

| Opção do `regras.js`       | Emagrecimento                   | Hipertrofia                 |
| -------------------------- | ------------------------------- | --------------------------- |
| `compostosQueGanhamSerie`  | 2                               | 3                           |
| `fasesComTiros`            | todas menos a semana leve       | Construção e Hipertrofia    |
| `tirosNoCardioLongo`       | não                             | sim                         |
| `aquecimentoEmSeries`      | não                             | sim                         |
| `cardioPadrao`             | bike                            | esteira                     |
| `textoDoAquecimento`       | o texto do plano                | o texto do plano            |
| `lembretesDoProximoCiclo`  | os lembretes do plano           | os do plano                 |
| `prontidao`                | mínimo de 4 semanas na 1ª fase  | mínimo de 3 na 1ª fase      |

O check-up médico e o botão "Joelho incomodou" funcionam igual nos dois.

### O plano de emagrecimento

O plano do PDF "Treino para emagrecimento" está em `js/planos/emagrecimento/`:

- **Exercícios** (`exercicios.js`): os do plano, cada um com a dica de
  execução e uma alternativa para quando o aparelho estiver ocupado. Só
  máquinas, smith e polia: nada de halter nem barra livre (caneleira, elástico
  e peso do corpo continuam nas alternativas). O `status` decide o que entra:
  `liberado` vai para os treinos, `alternativa` só aparece pela troca,
  `testar` e `fora` não entram. Os que saíram ficaram como `fora`, com
  `contaComo` apontando para quem ocupou o lugar, para o histórico não sumir.
- **Treinos por dias** (`modelos.js`): 1 a 3 dias = corpo inteiro (A, B, C);
  4 dias = Inferior A, Superior A, Inferior B e Superior B (anilhas A a D);
  5 dias = os 4 + Cardio + core (E) no meio; 6 dias = os 5 + Cardio longo (F).
  A letra vem do próprio treino, e não da posição na semana: o Treino E é
  sempre o E. Com 4 dias, os isolados têm 2 séries; com 5 ou 6, a última linha
  de cada treino sai e o core vai para o dia E.
- **Dias a mais na semana** (`DIAS_A_MAIS` em `modelos.js`): depois dos
  treinos da semana do ciclo, o botão "Adicionar treino" traz o próximo de uma
  ordem fixa, sem você escolher nada:

  | Dias do ciclo | Dias a mais, na ordem                      |
  | ------------- | ------------------------------------------ |
  | 1             | B, C, A, B e Cardio longo                  |
  | 2             | C, A, B e Cardio longo                     |
  | 3             | Inferior, Superior e Cardio longo          |
  | 4             | Cardio + core e Cardio longo               |
  | 5             | Cardio longo                               |
  | 6             | nenhum: o 7º dia é descanso                |

  Com 3 dias, o Inferior e o Superior usam a versão de 4 dias, alternam A e B
  a cada vez que você faz um e têm anilhas próprias (I roxa e S azul-petróleo).
- **Tempo por treino:** cerca de 1h30 com 1 ou 2 dias, 1h20 com 3, 1h10 com 4
  e 1h com 5 ou 6. O aquecimento é de 10 min até 3 dias e de 5 min depois.
- **Fases:** Adaptação (2 séries, 3 repetições sobrando), Construção (séries
  do plano), Consolidação (+1 série nos dois primeiros compostos de cada
  treino, até 4) e Semana leve (metade das séries, mesmas cargas). Quanto cada
  uma dura vem da prontidão, não da sua escolha; o mínimo da Adaptação é de 4
  semanas neste plano, por causa do joelho. Depois da semana leve, a sugestão
  volta para a Construção.
- **Cardio** (`regioes.js`): bike, bike horizontal e elíptico no fim do treino;
  hidroginástica ou natação também no Cardio longo; remo em `testar`. Cada
  aparelho tem o passo a passo (ajuste, como fazer, ritmo, intervalado e
  joelho). Os minutos começam no mínimo da faixa dos dias e sobem 5 min por
  semana quando você completa. O nível do aparelho é opcional.
- **Intervalado:** uma vez por semana no último treino da sequência (B com 2
  dias, C com 3, D com 4 a 6) e, na Consolidação, também no dia E. Só entra
  depois do check-up marcado em Configurações. Tiros de 30 s forte e 1 min 30 s
  leve, começando com 6 e subindo 1 a cada intervalado, até 10, com cronômetro
  que bipa e vibra a cada troca.
- **Aquecimento geral:** bike leve, mobilidade de quadril e tornozelo e uma
  série leve do primeiro exercício. Este plano não usa séries de aquecimento.

### O plano de hipertrofia

Está em `js/planos/hipertrofia/`. O documento completo do plano fica fora
deste repositório, porque tem dados pessoais; o resumo das regras que o site
aplica está no `CLAUDE.md`.

- **Exercícios** (`exercicios.js`): os do plano, cada um com a dica de
  execução e uma alternativa para quando o aparelho estiver ocupado. Máquinas,
  smith e polia, menos nos superiores do treino de 5 dias, que usam halter e
  barra; o smith conta como máquina, porque a barra corre guiada. O `status`
  decide o que entra: `liberado` vai para os treinos, `alternativa` só aparece
  pela troca, `testar` e `fora` não entram. **Nenhum exercício sai do banco:**
  quem deixa de estar num treino fica como `alternativa`, para aparecer em
  "Fiz outro no lugar", com `contaComo` apontando para quem ocupou o lugar.
  `fora` é só para o aparelho que a academia não tem. Os degraus de carga
  seguem a regra do plano: 1 a 2 kg em braço e ombro, 2,5 a 5 kg nos compostos
  de perna.
- **Treinos por dias** (`modelos.js`): 1 dia = Treino único; 2 e 3 dias =
  corpo inteiro (A, B e C); 4 dias = Inferior A, Superior A, Inferior B e
  Superior B; 5 dias = Empurrar, Puxar, Pernas, Superior e Inferior, com pesos
  livres nos superiores; 6 dias = Empurrar, Puxar e Pernas, A e B. Cada treino
  da semana leva a cor de uma anilha pela ordem em que aparece (A vermelha a F
  preta), e os dias a mais continuam a sequência, então a semana nunca repete
  uma cor.
- **Faixa curta dos principais:** na opção de 5 dias, na Hipertrofia, o supino
  reto com barra, a remada curvada com barra, o agachamento no smith e o stiff
  no smith vão para 6 a 10 repetições. A lista é `principaisDeFaixaCurta` no
  `regras.js`, e quem liga isso é o campo `faixaCurtaNaHipertrofia` da opção de
  dias. Nas outras fases e nas outras opções, 8 a 12.
- **Exercícios que só entram na Construção**: búlgaro no smith, supino no
  smith e barra fixa assistida. Na Readaptação, a linha do treino usa a versão
  de entrada (agachamento no smith, supino na máquina e puxada frente) e a
  troca acontece sozinha da Construção em diante (campo `semana5` nas tabelas,
  nome que ficou da época em que a fase vinha da semana do ciclo).
- **Séries de aquecimento** (`js/treino/aquecimento.js`, só neste plano):
  séries **extras**,
  antes das válidas do mesmo exercício. As válidas continuam com 100% da carga.
  - **Quem aquece:** o 1º exercício de cada região (inferior, superior e core)
    do treino do dia, seja ele composto ou isolado. Não é exercício fixo: como
    os treinos giram e a fase troca alguns na Construção, o exercício aquecido
    muda junto. Do 2º da região em diante não aquece — o primeiro já aqueceu a
    região.
  - **A ordem do dia manda.** Se o aparelho estiver ocupado e você arrastar
    outro para cima, ou trocar o primeiro por outro exercício, o aquecimento
    vai junto: ele é de quem abre a região hoje, qualquer que seja. O que você
    já marcou não some — se já começou a aquecer numa região, o aquecimento
    fica onde está, e quem subiu depois não ganha outro. Exercício já fechado
    também não ganha aquecimento novo.
  - **Medido em segundos** (prancha): a série fácil é de 15 a 20 s, bem abaixo
    do tempo das válidas.
  - **Quantas:** 1 série a ~50% × 8 na Readaptação e na semana de alívio;
    2 séries, a ~50% × 8 e ~80% × 5, na Construção e na Hipertrofia.
  - **Carga:** percentual × carga de trabalho do dia, arredondada para baixo no
    degrau do aparelho. Abaixo do menor peso, usa o menor. Mudar a carga de
    trabalho antes de aquecer refaz o aquecimento; depois de aquecer, não.
  - **Sem carga registrada ou peso do corpo:** 1 série fácil de 5 a 6
    repetições, sem carga calculada, com a orientação de subir aos poucos. Na
    barra fixa assistida, com mais assistência que nas válidas.
  - **Trocou pela alternativa:** o aquecimento vai com ela, pela carga
    registrada dela.
  - **Na tela:** entram na fila de séries, marcadas como "aquecimento", com
    pausa de 1 min entre elas e a pausa normal até a 1ª válida. Ficam fora da
    contagem "X de Y séries feitas", não entram no histórico nem na planilha e
    não mexem na carga registrada. A ficha do treino marca o exercício com
    "+ N séries de aquecimento".
  - **Aquecimento geral** (os minutos no cartão "Meta do dia"): 5 min leves
    de esteira ou bike, opcionais.
- **Cardio por treino:** 10 a 20 min moderado no corpo inteiro, 15 a 20 min
  moderado nos treinos de tronco e 10 a 15 min leve nos de perna. A caminhada
  longa (dia a mais) tem 30 a 40 min.
- **Dias a mais na semana** (`DIAS_A_MAIS` em `modelos.js`): depois que você
  faz os treinos da semana do ciclo, o botão "Adicionar treino" traz o
  próximo de uma ordem fixa, sem escolher nada:

  | Dias do ciclo | Dias a mais, na ordem                      |
  | ------------- | ------------------------------------------ |
  | 1             | B, C, A, B e Caminhada longa               |
  | 2             | C, A, B e Caminhada longa                  |
  | 3             | Inferior, Superior e Caminhada longa       |
  | 4             | Empurrar B e Caminhada longa               |
  | 5             | Caminhada longa                            |
  | 6             | nenhum: o 7º dia é descanso                |

  O treino adicionado vale só para aquela semana do ciclo e não mexe na fila.
  Ele é montado como se você tivesse escolhido o novo total de dias desde o
  começo. Com 3 dias, o Inferior e o Superior alternam A e B a cada vez que
  você faz um. Um por vez: o próximo só aparece depois que você fizer o
  anterior. Se adicionar e não fizer, ele some quando a semana vira. O botão
  para no 6º treino da semana.
- **Tempo por treino:** cerca de 1h45 com 1 dia, 1h30 com 2, 1h20 com 3,
  1h15 com 4, 1h05 com 5 e 1h com 6. O aquecimento é de 10 min até 3 dias e
  de 5 min depois.
- **Fases:** Readaptação (2 séries em tudo, 3 repetições sobrando),
  Construção (séries do plano, 2 sobrando), Hipertrofia (1 série a mais nos 3
  primeiros compostos, até 4, com 1 a 2 sobrando) e Semana de alívio (metade
  das séries, mesmas cargas). Quanto cada uma dura vem da prontidão, não da
  sua escolha; o mínimo da Readaptação é de 3 semanas neste plano. Depois da
  semana de alívio, a sugestão volta para a Construção.
- **Cardio** (`regioes.js`): caminhada inclinada na esteira (o principal),
  bike, elíptico, corrida alternada com caminhada e remo no fim do treino;
  a caminhada japonesa entra no dia de caminhada longa. Cada aparelho tem o
  passo a passo (ajuste, como fazer, ritmo e tiros). Os minutos começam no
  mínimo da faixa do treino e sobem 5 min por semana quando você completa. O
  nível do aparelho é opcional.
- **Tiros de 1 minuto:** da Construção em diante, 1 vez por semana no treino de
  tronco do fim da sequência (Superior B com 4 dias, Puxar B com 5 e 6) e, na
  Hipertrofia, também num segundo dia de tronco. Nunca em dia de perna: com 1
  a 3 dias, em que todo treino tem perna, eles vão para a caminhada longa.
  Ainda dependem do check-up médico marcado em Configurações. Tiros de 1 min
  forte e 2 min caminhando, começando com 6 e subindo até 8, com cronômetro
  que bipa e vibra a cada troca.

## Fases por prontidão

A fase **não tem duração escolhida**: ela continua até você cumprir os
critérios da passagem, que o app calcula com o que já registra
(`js/treino/prontidao.js`). Os números de cada plano ficam no objeto
`prontidao` de `js/planos/<perfil>/regras.js`.

Os 4 critérios da 1ª para a 2ª fase, e da 2ª para a 3ª:

| Critério            | 1ª → 2ª                                              | 2ª → 3ª                                                             |
| ------------------- | ---------------------------------------------------- | ------------------------------------------------------------------- |
| Tempo mínimo        | 3 semanas (hipertrofia) ou 4 (emagrecimento)         | 4 semanas                                                            |
| Cargas              | em 80% dos exercícios, nada abaixo da faixa nas 2 últimas vezes | força estimada maior que no começo em 2 de cada 3, e nenhuma carga baixada |
| Dor articular       | nenhuma marcada nas últimas 2 semanas                | igual                                                                |
| Constância          | 80% ou mais nas 2 últimas semanas                    | igual                                                                |

**Não existe exigência de prática.** A fase não cobra mais ter feito cada
exercício um número mínimo de vezes: um exercício que entra pouco na semana
não trava mais a passagem. Quem cuida da frequência é a constância.

- **3ª fase → semana leve:** não é prontidão, é cansaço. Depois de 3 semanas,
  entra quando aparecerem 2 exercícios com a carga baixada ou dor articular
  nas últimas 2 semanas. Sem cansaço, entra ao completar 6 semanas.
- **Semana leve → 2ª fase:** depois de 7 dias.
- **Mais de 2 semanas sem treinar:** volta pela 1ª fase, marcada como
  **retorno**, com mínimo de 2 semanas.
- **Fase travada** (2 semanas além do mínimo): o Início destaca o que falta,
  com a dica — cargas paradas pedem rever sono, proteína e comida; constância
  baixa pede planejar menos dias; dor que volta pede avaliação.
- A fase pode atravessar ciclos: mudar os dias por semana não a reinicia,
  porque ela tem o próprio início (`ciclo.inicioDaFase`).
- Dá para avançar antes da hora, a qualquer momento: o Início e a tela Ciclo
  levam ao Novo ciclo, onde você marca a fase que quiser. A tela só mostra um
  aviso quando a fase escolhida está à frente da sugerida.
- As cargas de um exercício contam só com o id dele e o da alternativa: o
  exercício que saiu no lugar daquele (campo `contaComo`) não entra, porque é
  outro aparelho.

Por quê: tendões se adaptam mais devagar que o músculo, então o tempo mínimo
não encurta com mais dias na semana (Mersmann 2021). Em quem não treinava, a
carga do agachamento parou de variar entre a 3ª e a 4ª sessão (Silva-Batista
2011). A semana leve costuma vir a cada 4 a 6 semanas (Bell 2023, Rogerson
2024).

## Treino feito fora do app

O botão **Registrar treino feito fora**, no Início, abre três caminhos:

| Caminho                    | O que acontece                                                                   |
| -------------------------- | -------------------------------------------------------------------------------- |
| Escolher os exercícios     | Você marca o que fez (com busca por nome) e o app monta um treino normal, com cartões de séries, carga e repetições |
| Usar um treino do plano    | Uma cópia de um treino do ciclo, já com os exercícios, mantendo a letra e a cor dele |
| Só marcar que treinei      | Registra o dia, sem exercício nenhum. Nenhuma carga muda                           |

Em todos os casos ele entra como **dia a mais**:

- **não mexe em qual treino vem agora** — o treino do plano continua na fila,
  no lugar em que estava;
- conta como dia treinado no hábito Treinos e na constância, nos dois lados
  (planejado e feito), como qualquer dia a mais;
- **não** consome a ordem dos dias a mais do plano: o botão "Adicionar treino"
  continua oferecendo o mesmo de antes;
- aparece no histórico do Ciclo com a anilha **L** (marrom) e a marca "dia a
  mais". Quando é cópia de um treino do plano, mantém a anilha do original.

Cancelar o registro no meio não deixa nada para trás.

## Trocar e acrescentar exercício no dia

Dentro do treino em andamento, com o cartão aberto e antes da 1ª série:

- **Fiz outro no lugar** abre o banco inteiro (liberados e alternativas),
  inclusive exercícios que não estão mais no plano, com busca por nome. Serve
  para o dia em que você fez outro exercício: ele conta normalmente, com a
  carga que você já tem registrada para ele.
  - A lista vem na ordem da troca: a alternativa do plano em destaque no alto,
    depois o mesmo grupo de quem está saindo (Peito, Costas…), o resto da
    região dele e por último as outras regiões.
  - Ficam de fora os exercícios que já estão no treino do dia, para o treino
    não repetir o mesmo movimento, e os que a academia não tem.
  - A troca vale só para aquela sessão: na próxima vez, o treino volta com o
    exercício do plano. A carga fica no exercício que você fez, e o registro
    guarda a linha do plano no campo `base`.
- **Aparelho ocupado? Trocar por X** continua como atalho de um toque para a
  alternativa do plano, e **Voltar para X** desfaz.
- **Fiz mais um exercício**, no fim da lista, acrescenta um que não estava no
  treino. Ele entra com a dose do plano, abre o cartão na hora e tem um botão
  **Tirar do treino** enquanto estiver em branco.

O número de séries é sempre o do dia (a fase já ajustou); a faixa de
repetições vem do exercício que entra, para um isolado não herdar a faixa do
composto que ele substituiu.

## Progressão de carga

- Cada exercício tem uma meta de repetições (ex.: 10 a 12).
- **Sobe:** fez **todas** as séries no topo da meta com a mesma carga; no
  próximo treino a carga sobe o `incremento` do exercício.
- **Segura:** a maioria das séries ficou abaixo do mínimo. Em 2 treinos
  seguidos a carga se mantém; no 3º, baixa uns 10%.
- **Joelho incomodou** (exercícios de perna): encerra o exercício no dia, e ele
  volta no treino seguinte com uns 15% menos carga. É a regra de dor
  articular do plano (acima de 3 de 10 encerra o exercício).
- **Alternativa:** tem carga própria; voltar ao exercício principal retoma a
  carga dele.
- **Semana leve (ou de alívio):** nenhuma carga muda.
- **Séries de aquecimento:** ficam fora de tudo — volume, constância,
  progressão e histórico.
- Exercícios sem carga (prancha, elástico, barra fixa assistida): ao bater o
  topo da meta, o app avisa que dá para dificultar — na barra fixa, tirando
  assistência.
- As repetições de cada série começam com o que você fez da última vez com a
  mesma carga. Se a carga subiu, começam no mínimo da meta.
- "Já fiz, só marcar como feito" conta o treino sem mexer nas cargas.

## Estrutura de pastas

```
central-de-treino/
├── index.html                  página única do app
├── manifest.webmanifest        permite instalar na tela inicial
├── sw.js                       funciona offline e busca atualizações
├── README.md
├── apps-script/Codigo.gs       vai dentro da planilha (ver Cópia na planilha)
├── ferramentas/                baixar a cópia de uma planilha (ver Backup em arquivo)
├── testes/                     referência dos treinos (ver Como testar)
├── css/estilos.css             visual (cores e tamanhos no topo do arquivo)
├── fontes/                     fonte Archivo + licença
├── icones/                     ícones do app
└── js/
    ├── app.js                  inicia o app, rotas (#/hoje, #/sessao...) e eventos
    ├── config.js               dias, limites e valores iniciais das configurações
    ├── estado.js               carrega, altera, salva e migra os dados
    ├── perfil.js               perfil do celular, chaves de cada um e migração
    ├── armazenamento/
    │   ├── index.js            armazenamento local usado pelo app
    │   ├── local.js            salva no navegador do celular
    │   ├── sincronizacao.js    quando e o que mandar para a planilha
    │   ├── planilha.js         conversa com o Apps Script
    │   └── tabelas.js          monta as abas para ver na planilha
    ├── dados/                  fachadas: reexportam o plano do perfil ativo
    │   ├── exercicios.js       exercícios do plano e alternativas
    │   ├── modelos.js          fases e treinos de 1 a 6 dias
    │   └── regioes.js          regiões do corpo e tipos de cardio
    ├── planos/
    │   ├── index.js            escolhe o plano pelo perfil ativo
    │   ├── emagrecimento/      exercicios, modelos, regioes e regras do plano
    │   └── hipertrofia/        o mesmo, do outro plano
    ├── habitos/
    │   └── regras-dos-habitos.js  metas, contagens e resumo do mês
    ├── treino/
    │   ├── gerador.js          monta os treinos do ciclo
    │   ├── aquecimento.js      quem aquece, quantas séries e com qual carga
    │   ├── regras-do-ciclo.js  ciclo, fila, constância e sugestão da próxima fase
    │   ├── prontidao.js        os critérios que fecham a fase
    │   ├── sessao.js           treino em andamento (séries, troca de exercício, ordem dos cartões, cardio, pausa, finalizar)
    │   ├── historico.js        histórico de cada exercício, para a aba Exercícios
    │   └── progressao.js       regras da progressão de carga
    ├── telas/
    │   ├── perfil.js           "Quem está treinando?" (rota #/perfil)
    │   ├── hoje.js             Início: botão do treino + hábitos (rota #/hoje)
    │   ├── habitos.js          lista de hábitos
    │   ├── habito.js           criar e editar um hábito
    │   ├── sessao.js           treino em andamento
    │   ├── novo-ciclo.js       escolher a fase e os dias por semana
    │   ├── registrar.js        registrar um treino feito fora do app
    │   ├── ciclo.js            treinos, histórico, cargas atuais
    │   ├── treino.js           ficha de qualquer treino do ciclo
    │   ├── configuracoes.js    pausa, opções do treino e dados
    │   ├── exercicios.js       aba Exercícios, por região do corpo
    │   ├── exercicio.js        página de um exercício (gráfico, cargas, histórico)
    │   └── comum.js            partes usadas por mais de uma tela
    ├── ui/
    │   ├── componentes.js      anilha, barra, ficha
    │   ├── reordenar.js        lista que se reordena arrastando os cartões
    │   ├── calendario.js       semana do treino, calendário do mês e quadradinhos
    │   ├── grafico.js          gráfico de linha em SVG
    │   ├── cronometro.js       relógio da pausa, bipe, vibração e tela ligada
    │   ├── avisos.js           aviso com "Desfazer" e confirmação
    │   └── html.js             templates com escape automático
    └── util/
        ├── datas.js
        └── texto.js            plural, kg, tempo e duração
```

## Como testar no computador

O JavaScript está dividido em módulos, e o navegador não carrega módulos
abrindo o `index.html` com dois cliques. Rode um servidor simples dentro da
pasta do projeto:

```
python -m http.server 8000
```

e abra `http://localhost:8000`.

Para testar os dois perfis no mesmo navegador, troque em Configurações → Perfil
ou apague a chave `central-de-treino-perfil` no console.

### Referência dos treinos

`testes/` guarda tudo o que o gerador de cada plano monta (treinos da semana,
dias a mais, resumo do modelo e ordem dos dias a mais, em 1 a 6 dias e nas 4
fases). Serve para conferir que uma mudança no motor não mexeu em nenhum dos
planos sem querer:

```
node testes/gerar-referencia.mjs . /tmp/depois.json emagrecimento
node testes/comparar-referencia.mjs testes/referencia-emagrecimento.json /tmp/depois.json emagrecimento
```

O mesmo com `hipertrofia`. Os arquivos `testes/referencia-*.json` são a foto
atual dos treinos: qualquer diferença falha. Mudou os treinos de propósito?
Gere a referência de novo por cima do arquivo do plano:

```
node testes/gerar-referencia.mjs . testes/referencia-emagrecimento.json emagrecimento
```

### Banco de exercícios

Confere o banco e os treinos dos dois planos: toda linha aponta para um
exercício liberado, toda alternativa existe, todo `contaComo` aponta para quem
ocupou o lugar, nenhum banco tem dois exercícios com o mesmo nome e os nomes
dos exercícios de polia seguem a regra (posição, acessório, "um braço"). Halter
e barra só nos treinos de 5 dias do Bruno; em qualquer outro treino dos dois
planos, nada de peso livre.

```
node testes/conferir-maquinas.mjs .
```

### Treino de 5 dias e troca livre

Confere a opção de 5 dias do Bruno — as 5 tabelas do documento na Hipertrofia,
as séries de cada fase, o volume da semana por músculo e nenhuma alternativa
no mesmo treino do exercício dela — e a troca por outro exercício do banco: o
que a lista mostra e onde a carga fica.

```
node testes/conferir-5-dias.mjs .
```

Só o plano de hipertrofia tem treino de 5 dias com pesos livres, então este
roda só nele.

### Fases por prontidão

Monta estados à mão, com a data de hoje fixa, e confere o que o motor decide
em cada cenário: tempo mínimo, cargas, dor, constância, semana leve, retorno
depois de uma pausa e a migração dos dados antigos. O perfil é
obrigatório, porque os números são de cada plano:

```
node testes/conferir-prontidao.mjs hipertrofia .
```

O mesmo com `emagrecimento`.

### Registrar, trocar e acrescentar

Confere o treino feito fora do app (que não pode mexer na fila nem consumir a
ordem dos dias a mais), a troca por qualquer exercício do plano, o acréscimo
de um exercício no dia e a lista cheia da aba Exercícios:

```
node testes/conferir-registro.mjs hipertrofia .
```

O mesmo com `emagrecimento`.

## Publicar e atualizar no GitHub Pages

- **Primeira vez:** envie os arquivos mantendo as pastas, com o `index.html`
  na raiz. Em **Settings → Pages**, escolha **Deploy from a branch**, branch
  `main`, pasta `/ (root)`.
- **Atualizações:** cada entrega vem num zip completo, já nas pastas certas,
  com a lista dos arquivos alterados na conversa. Extraia por cima do projeto
  e envie os arquivos.
- Se o celular ainda mostrar a versão antiga depois de publicar, feche e abra
  o app de novo.

## Limites do navegador

- O bipe e a vibração só funcionam com o app aberto na tela. Com a opção
  "Manter a tela ligada", o celular não bloqueia durante o treino.
- O iPhone não vibra pelo navegador, então lá o aviso é só o bipe.
- O cronômetro usa o horário de término: se a tela apagar, o tempo continua
  certo quando ela voltar.

## Onde mexer

| Quero mudar...                                       | Arquivo                    |
| ---------------------------------------------------- | -------------------------- |
| Exercícios, alternativas, dicas e status             | `js/planos/<perfil>/exercicios.js` |
| Treinos por dias, fases, séries e minutos de cardio  | `js/planos/<perfil>/modelos.js` |
| Ordem dos dias a mais na semana                      | `js/planos/<perfil>/modelos.js` |
| Aparelhos de cardio, passo a passo e intervalado     | `js/planos/<perfil>/regioes.js` |
| O que muda de um plano para o outro                  | `js/planos/<perfil>/regras.js` |
| Tempo mínimo e critérios que fecham a fase           | `js/planos/<perfil>/regras.js` |
| A conta dos critérios de prontidão                   | `js/treino/prontidao.js`   |
| Atualizar os treinos do ciclo quando o plano muda    | `js/treino/regras-do-ciclo.js` |
| Dose de um exercício que entra fora do treino montado | `js/treino/gerador.js`    |
| Registro de um treino feito fora do app              | `js/treino/regras-do-ciclo.js` |
| Trocar e acrescentar exercício no dia                | `js/treino/sessao.js`      |
| Regra das séries de aquecimento                      | `js/treino/aquecimento.js` |
| Ordem dos cartões do treino em andamento             | `js/treino/sessao.js`      |
| Arrasto das listas que se reordenam                  | `js/ui/reordenar.js`       |
| Ordem do rodízio dos treinos e quem é o próximo      | `js/treino/regras-do-ciclo.js` |
| Perfis, chaves de cada um e migração                 | `js/perfil.js`             |
| Regras da progressão                                 | `js/treino/progressao.js`  |
| Cores e sugestões de hábitos                         | `js/habitos/regras-dos-habitos.js` |
| Valores iniciais e limites das configurações         | `js/config.js`             |
| Tempos da cópia na planilha                          | `js/config.js`             |
| Colunas das abas da planilha                         | `js/armazenamento/tabelas.js` |
| Cores, fonte, espaçamentos                           | `css/estilos.css`          |

Ao criar um arquivo novo, adicione o caminho dele na lista `ARQUIVOS` do
`sw.js` para ele também funcionar offline.

## Onde ficam os dados

No navegador do celular (`localStorage`, chave `central-de-treino:<perfil>`),
que é o dono dos dados. A conexão com a planilha fica em
`central-de-treino-planilha:<perfil>`, e o perfil escolhido, em
`central-de-treino-perfil`. Com a planilha conectada, uma cópia vai para o
Google Planilhas (seção abaixo), e é por ela que os dados voltam se o navegador
for limpo ou se você trocar de celular. Os dados da versão anterior são
convertidos sozinhos na primeira abertura, e os de antes dos perfis (chave
`central-de-treino`, sem perfil) são movidos para o perfil escolhido.

Formato salvo (versão 5): `revisao` (sobe a cada mudança; a cópia na
planilha compara por ele), `ciclos` (com o histórico e as séries de cada
treino, e em `extras` os dias a mais adicionados em cada semana),
`progressao` (carga atual, última vez e melhor marca por exercício),
`habitos` (nome, cor, meta e dias feitos), `habitoTreinos` (a meta dos
treinos), `configuracoes` e `sessaoEmAndamento`.

## Cópia na planilha

O app salva tudo no celular primeiro, o que é rápido e funciona sem sinal, e
manda uma cópia para uma planilha do Google:

- 8 segundos depois da última mudança;
- durante um treino em andamento, só quando o app sai da tela, para não
  gastar internet a cada série;
- sem internet, ele tenta de novo em 1, 5 e 15 minutos e quando a conexão
  volta. Configurações mostra quando foi o último envio.

### Instalar (uma vez, na conta Google)

1. Crie uma planilha nova no Google Planilhas, por exemplo "Central de Treino".
2. Na planilha, abra **Extensões → Apps Script**. Apague o código de exemplo,
   cole todo o conteúdo de `apps-script/Codigo.gs` e salve.
3. No seletor de funções, escolha **configurar** e clique em **Executar**. O
   Google pede autorização: escolha a conta, clique em **Avançado** e em
   **Acessar** (o aviso de app não verificado é normal em script pessoal).
   No registro de execução aparece a **chave do app**.
4. Clique em **Implantar → Nova implantação**. Em tipo, escolha **App da Web**,
   com **Executar como: eu** e **Quem pode acessar: qualquer pessoa**.
   Implante e copie o endereço, que termina em `/exec`.
5. No celular, abra o app, vá em **Configurações → Cópia na planilha**,
   cole o endereço e a chave e toque em **Conectar planilha**.

"Qualquer pessoa" só deixa o endereço responder. Sem a chave, a planilha
recusa tudo. O endereço e a chave ficam só no celular, fora dos dados e do
GitHub. Se a chave vazar, rode **trocarChave** no Apps Script e conecte o app
de novo com a chave nova.

Para atualizar o `Codigo.gs` no futuro: cole o código novo, salve e use
**Implantar → Gerenciar implantações → editar (lápis) → Versão: nova versão**.
Assim o endereço continua o mesmo.

### O que fica na planilha

| Aba        | O que tem                                                         |
| ---------- | ----------------------------------------------------------------- |
| Treinos    | Um treino por linha: data, nome, fase, dia a mais, séries e cardio |
| Séries     | Cada série: exercício, carga, repetições (ou segundos) e meta      |
| Cargas     | Carga atual de cada exercício, o que acontece na próxima vez e a melhor marca |
| Hábitos    | Cada dia feito de cada hábito                                     |
| Ciclos     | Cada ciclo: fase, dias por semana, treinos feitos e constância    |
| Backup     | Escondida: a cópia completa que o app usa para restaurar. Não edite. |

As abas são só para ver: elas são reescritas a cada envio, então o que for
mudado nelas se perde. Os mais recentes ficam em cima.

### Regras de segurança

- **Só um aparelho salva na planilha.** Se outro tentar (um celular de teste ou
  o antigo), a planilha recusa e o app pergunta o que fazer, sem apagar nada.
- **Celular novo ou navegador limpo:** é só conectar de novo. Se o celular
  estiver vazio, o app traz os dados da planilha sozinho. Se os dois lados
  tiverem dados, ele pergunta qual manter.
- **Apagar todos os dados** (Configurações) apaga só o celular e desconecta a
  planilha, que continua com a cópia.
- O Google Planilhas também guarda o histórico de versões (**Arquivo →
  Histórico de versões**), mais uma rede de segurança.

## Backup em arquivo

Fora do Google, o backup é um arquivo `.json` com tudo de um plano: ciclos,
histórico, cargas, hábitos e configurações. Não leva a conexão com a planilha,
que é de cada aparelho.

**Pelo app:** Configurações → Dados.

- **Baixar backup** salva `central-de-treino-<plano>-<data>.json` no celular.
- **Restaurar de um arquivo** troca os dados do plano ativo pelo arquivo,
  depois de confirmar. Se os exercícios do arquivo parecerem ser do outro
  plano, o aviso diz isso antes — cada plano tem o próprio banco, e um arquivo
  restaurado no plano errado deixa os treinos salvos sem os exercícios deles.
  Com a planilha conectada, a cópia dela passa a ser a restaurada.

É também o conserto para quem escolheu o plano errado na primeira abertura:
baixe o backup, troque de plano em Configurações e restaure o arquivo lá.

**Pelo computador**, direto da planilha, sem precisar do celular:

```
node ferramentas/baixar-planilha.mjs <endereco> <chave> backup.json
```

O endereço e a chave são os mesmos que estão em Configurações → Cópia na
planilha (o endereço termina em `/exec`). Cada plano tem a planilha dele, então
rode uma vez para cada. O script só lê: não grava nada na planilha e não muda o
aparelho que salva nela. O arquivo que ele gera é o mesmo que "Restaurar de um
arquivo" aceita.

## Próximos passos

1. Pergunta de local de treino (academia ou casa) na tela de novo ciclo.
2. Avaliações (bioimpedância, cintura) e dieta.
3. Faixa de 6 a 10 repetições nos quatro principais (agachamento no smith,
   supino no smith, stiff no smith e remada baixa) a partir da Hipertrofia
   (o plano deixa opcional).

---

Fonte: Archivo, licença SIL Open Font License (`fontes/OFL.txt`).
