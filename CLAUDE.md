# Central de Treino

Site pessoal de treino e hábitos, usado no celular durante a academia. Um
código, um endereço e dois planos: emagrecimento e hipertrofia, com a mesma
lógica de funcionamento.

## Stack

- HTML, CSS e JavaScript puro, sem framework e sem build.
- Hospedado no GitHub Pages, em repositório público.
- Dados salvos no próprio celular (localStorage). O Google Planilhas (via Apps
  Script) é só cópia de leitura e backup: o app não lê de volta da planilha.
- Sem login obrigatório.
- Mobile-first: todo layout precisa funcionar bem no celular antes do desktop.

## Perfis e planos

Cada celular escolhe o plano uma vez, na primeira abertura, e pode trocar em
Configurações. A escolha decide **as chaves dos dados** e **qual plano carrega**.
No código, essa escolha se chama perfil.

```
js/perfil.js        perfil ativo, chaves de cada um e migração dos dados antigos
js/planos/
  index.js          escolhe o plano pelo perfil ativo
  emagrecimento/  exercicios.js  modelos.js  regioes.js  regras.js
  hipertrofia/    exercicios.js  modelos.js  regioes.js  regras.js
js/dados/           fachadas: reexportam exercicios, modelos e regioes do plano ativo
```

Telas e armazenamento importam de `js/dados/`, nunca do plano direto. Quem
precisa das opções do plano importa `{ regras }` de `js/planos/index.js`.

Regras da arquitetura, para não quebrar um plano ao mexer no outro:

- **Cada plano tem o próprio banco de exercícios.** Os mesmos ids existem nos
  dois com dica, alternativa, status e incremento diferentes. Nunca mexer no
  banco de um achando que vale para o outro.
- **O motor (`js/treino/`) é um só.** Diferença de comportamento entre os
  planos vira opção em `js/planos/<perfil>/regras.js`, nunca um `if` por
  perfil no gerador:

  | Opção                      | Emagrecimento              | Hipertrofia              |
  | -------------------------- | -------------------------- | ------------------------ |
  | `compostosQueGanhamSerie`  | 2                          | 3                        |
  | `fasesComTiros`            | todas menos a semana leve  | Construção e Hipertrofia |
  | `tirosNoCardioLongo`       | não                        | sim                      |
  | `aquecimentoEmSeries`      | não                        | sim                      |
  | `textoDoAquecimento`       | o texto de cada plano      | o texto de cada plano    |
  | `cardioPadrao`             | bike                       | esteira                  |
  | `lembretesDoProximoCiclo`  | os lembretes de cada plano | os de cada plano         |
  | `prontidao`                | mínimo de 4 semanas na 1ª  | mínimo de 3 na 1ª        |
  | `principaisDeFaixaCurta`   | nenhum                     | 6 ids, 6–10 na 3ª fase   |
  | `faixaCurta`               | `null`                     | 6 a 10 repetições        |

- **Os treinos são identificados por chave** (`inteiro-a`, `inferior-a`,
  `cardio-core`…). A letra da anilha sai de `modelo.letra` quando o plano tem
  uma (emagrecimento) e da posição na semana quando não tem (hipertrofia).
- **O perfil só muda com o recarregamento da página.** `escolherPerfil` e
  `esquecerPerfil` chamam `location.reload()`. Por isso os módulos podem
  calcular a chave e o plano uma vez, no carregamento.
- **Mudou o motor? Rode a referência dos treinos** (`testes/`, instruções no
  README). Ela prova que os dois planos continuam montando exatamente os
  mesmos treinos.
- **Arquivo novo entra no `ARQUIVOS` do `sw.js`**, e o nome do cache sobe.

## Regras que o site aplica, por plano

### Plano de emagrecimento

Fonte: o PDF "Treino para emagrecimento".

- **Dias por semana escolhem a divisão:** 1 a 3 dias corpo inteiro (A, B, C);
  4 dias Inferior A, Superior A, Inferior B e Superior B; 5 dias os 4 mais o
  Cardio + core (E) no meio; 6 dias os 5 mais o Cardio longo (F).
- **Linhas `so4`:** com 5 ou 6 dias, a última linha de cada treino dividido
  sai (o core vai para o dia E e a elevação lateral sai).
- **Fases:** Adaptação (2 séries, 3 sobrando), Construção (séries do plano, 2
  sobrando), Consolidação (+1 série nos 2 primeiros compostos, até 4) e Semana
  leve (metade das séries, sem intervalado). Quanto cada uma dura, ver "Fases
  por prontidão".
- **Só máquinas, smith e polia:** nada de halter nem barra livre. Caneleira,
  elástico e peso do corpo continuam nas alternativas.
- **Intervalado:** 1 vez por semana no treino marcado da opção (B com 2 dias,
  C com 3, D de 4 a 6) e, na Consolidação, também no Cardio + core. Tiros de
  30 s forte e 90 s leve, de 6 a 10, subindo 1 a cada intervalado concluído.
- **Cardio:** bike, bike horizontal e elíptico; hidroginástica só no Cardio
  longo; remo em teste. Começa pela bike.
- **Aquecimento:** só o geral, em minutos. Este plano não usa séries de
  aquecimento.

### Plano de hipertrofia

O documento completo do plano **não fica neste repositório**: ele tem dados
pessoais (peso, medidas, bioimpedância e metas) e o repositório é público.
Fica só no computador, e o `.gitignore` cobre `docs/treino-hipertrofia-*` e
`docs/Treino-*.pdf` (o do plano de emagrecimento também). Se um plano mudar,
atualizar o documento lá e refletir aqui só o que o site aplica.

- **Dias por semana escolhem a divisão:** 1 dia treino único; 2 e 3 dias corpo
  inteiro; 4 dias inferior/superior; 5 dias empurrar/puxar/pernas mais
  superior/inferior; 6 dias empurrar/puxar/pernas 2x. A sequência roda;
  treino perdido é o próximo (não pula).
- **Fases:** Readaptação (2 séries, esforço 7), Construção (3 séries, esforço
  8), Hipertrofia (3 a 4 séries nos 3 primeiros compostos, esforço 8 a 9) e
  semana de alívio (metade das séries). Quanto cada uma dura, ver "Fases por
  prontidão".
- **Só máquinas, smith e polia**, menos nos superiores do treino de 5 dias,
  que usam halter e barra. O smith conta como máquina, porque a barra corre
  guiada. Os inferiores seguem com máquina e smith em todas as opções.
- **Exercícios que só entram na Construção:** búlgaro no smith, supino no
  smith e barra fixa assistida. Quem decide quando eles entram é a fase, pelo
  campo `semana5` em `modelos.js` (o nome ficou da época em que a fase vinha
  da semana do ciclo).
- **Faixas:** compostos 8 a 12, isolados 10 a 15. Na opção de 5 dias, na
  Hipertrofia, os principais do plano vão para 6 a 10: a lista é
  `principaisDeFaixaCurta` em `regras.js`, e quem liga isso é o campo
  `faixaCurtaNaHipertrofia` da opção, em `modelos.js`.
- **Volume:** 12 a 16 séries por músculo na semana; 15 a 20 na opção de 5
  dias, que por isso tem isolados com 4 e 5 séries nas tabelas.
- **Tiros:** 1 min forte e 2 min caminhando, de 6 a 8, da Construção em
  diante, 1 vez por semana e nunca em dia de perna; com 1 a 3 dias vão para a
  caminhada longa. Na Hipertrofia, um 2º dia de tiros, menos na opção de 5
  dias: lá só o Empurrar leva tiros, porque Puxar e Superior são vésperas de
  dia de perna (`intervaladoExtra: null`).
- **Aquecimento** (`js/treino/aquecimento.js`): séries extras antes das
  válidas, que continuam com 100% da carga.
  - Só no 1º exercício de cada região (`REGIOES_QUE_AQUECEM`: inferior,
    superior e core) do treino do dia — composto ou isolado, tanto faz. Do 2º
    da região em diante não aquece, porque o 1º já aqueceu ela.
  - **Quem aquece segue a ordem do dia, não a do plano** (`ajustarAquecimento`,
    em `js/treino/sessao.js`): é o 1º de cada região entre os cartões que ainda
    faltam, na ordem da tela. Roda de novo a cada mudança na lista — arrastar,
    trocar por outro, acrescentar e tirar —, então o aquecimento acompanha quem
    subiu. Duas travas: região que já começou a aquecer fica onde está (nada do
    que foi marcado some, e ninguém aquece duas vezes), e exercício já fechado
    não ganha aquecimento novo.
  - Medido em segundos (prancha): a série fácil também é em segundos,
    `DOSE_SEM_CARGA.segundos`.
  - Readaptação e alívio: 1 série a ~50% × 8. Construção e Hipertrofia:
    ~50% × 8 e ~80% × 5.
  - Carga = % × carga de trabalho do dia, arredondada para baixo. Sem carga
    registrada, só orienta aquecer subindo aos poucos.
  - Peso do corpo ou barra assistida: 1 série fácil de 5 a 6 repetições. Se
    trocar pela alternativa, o aquecimento vai para ela.
  - Não contam para volume, constância nem progressão, e não alteram a carga
    registrada.
- **Cardio:** caminhada inclinada na esteira é o principal; bike, elíptico,
  corrida alternada e remo também entram.

## Regras compartilhadas pelos dois planos

- **Fases por prontidão** (`js/treino/prontidao.js`): a fase **não tem duração
  escolhida**. Ela acaba quando os 4 critérios fecham: tempo mínimo na fase,
  cargas (firmes na Adaptação, subindo na Construção), nenhuma dor articular
  nas últimas 2 semanas e 80% de constância nas 2 últimas semanas. Os números
  são de cada plano, no objeto `prontidao` de `js/planos/<perfil>/regras.js`;
  o motor só faz a conta.
  - **Não existe critério de prática.** A passagem não cobra ter feito cada
    exercício um número mínimo de vezes: quem cuida da frequência é a
    constância. Por isso não há `praticaMinima` no `regras.js` de nenhum
    plano.
  - A **3ª fase** não passa por prontidão: a semana leve entra por cansaço
    depois de 3 semanas (2 exercícios com a carga baixada ou dor), ou ao
    completar 6. A **semana leve** fecha com 7 dias.
  - Mais de 14 dias sem treinar volta à 1ª fase, marcada como **retorno**, com
    tempo mínimo menor (`ciclo.retorno`).
  - A fase pode atravessar ciclos (mudar os dias por semana não a reinicia):
    por isso ela tem o próprio início, em `ciclo.inicioDaFase`.
  - **Fase travada** (2 semanas além do mínimo): o Início destaca o que falta,
    com a dica do plano.
  - A pessoa pode avançar antes da hora; o app só mostra um aviso. O caminho
    é sempre o mesmo, com ciclo em andamento ou sem nenhum: o Novo ciclo
    (`#/novo-ciclo`), aberto pelo link fixo do cartão da fase no Início
    ("Mudar de fase ou de dias por semana") e pelo botão "Montar novo ciclo:
    fase e dias" na tela Ciclo.
  - Detalhes e os critérios em tabela: `docs/fases-e-maquinas.md`.
- **Treino de 5 dias do Bruno, troca livre e nomes da polia:** detalhes em
  `docs/treino-5-dias.md`.
- **O ciclo em andamento quando o plano muda** (`js/treino/regras-do-ciclo.js`):
  `ciclo.treinos` é uma foto do plano tirada na criação do ciclo, e é isso que
  mantém o mesmo treino do começo ao fim. Uma mudança no plano, então, não
  chega sozinha a quem está no meio de um ciclo.
  - `treinosForaDoPlano(ciclo)` compara treino a treino, pelo id (a letra),
    com o que `montarTreinos` faria hoje; a ordem não entra na conta, porque o
    rodízio é arrastável. Havendo diferença, o Início e a tela Ciclo mostram a
    faixa "O plano de treinos mudou" (`faixaDoPlanoMudou`, em
    `js/telas/comum.js`).
  - `atualizarTreinosDoCiclo(ciclo)` remonta os treinos e os dias a mais ainda
    não feitos. Ficam como estão: histórico, cargas, fase, `inicioDaFase`, a
    ordem escolhida no arrasto e quem é o próximo (remapeado pelo id). A
    sessão em andamento tem a própria cópia dos exercícios, então ela termina
    como começou.
  - **O histórico guarda o nome do dia:** `concluirTreino` grava `letra` e
    `nome` na sessão, e `rotuloDoFeito(ciclo, sessao)` prefere esses campos.
    Assim um treino feito como "Superior A" não vira "Empurrar" quando o ciclo
    é atualizado. A tela Ciclo e a planilha usam essa função.
  - A migração 5 → 6 do estado (`js/estado.js`) chama a mesma função: é o
    mesmo remonte, por caminhos diferentes.
- **Treino feito fora do app** (`#/registrar`, botão "Registrar treino feito
  fora" no Início): para o dia em que você treinou com outra pessoa ou em
  outra academia. Três caminhos: escolher os exercícios, copiar um treino do
  ciclo ou só marcar o dia. Nos dois primeiros, vira uma sessão normal, com
  cartões de séries e progressão.
  - Ele entra como **dia a mais**: vive em `ciclo.extras` com
    `extra.livre: true`, **não mexe em `ciclo.proximo`** e conta na constância
    nos dois lados (planejado e feito), como qualquer dia a mais.
  - O `livre` existe para ele **não** consumir a ordem dos dias a mais do
    plano (`DIAS_A_MAIS`) nem ficar pendente em `resumoDaSemana`.
  - Cancelar o registro no meio apaga o treino solto
    (`limparTreinosLivresSoltos`).
- **Trocar e acrescentar exercício no treino em andamento**: o botão "Fiz
  outro no lugar" abre o banco inteiro (liberados e alternativas), inclusive
  exercícios que não estão mais no plano; "Aparelho ocupado?" continua como
  atalho para a alternativa. "Fiz mais um exercício" acrescenta um que não
  estava no treino, marcado com `aMais` e com um botão para tirar. A troca só
  vale antes da 1ª série válida.
  - **Quem a lista mostra** (`opcoesDeTroca`, em `js/treino/sessao.js`): a
    alternativa do plano primeiro, depois o mesmo grupo de quem está saindo, o
    resto da região dele e por último as outras regiões. Ficam de fora os
    `fora` e os que já estão no treino do dia, para o treino não repetir o
    mesmo exercício. A tela só desenha o que essa função devolve.
  - **A troca vale para a sessão.** Na próxima vez, o treino volta com o
    exercício do plano: a sessão é montada de novo a partir de
    `ciclo.treinos`.
  - **A carga fica no id do exercício feito**; o exercício da linha do plano
    fica em `item.base` e vai para o registro da sessão no campo `base`, que é
    como a tela sabe que houve troca. A carga não volta para o exercício do
    plano: é outro aparelho.
  - A dose de quem entra vem de `doseSugerida` (`js/treino/gerador.js`): a
    linha do plano em que ele aparece; se não aparece, as séries de quem ele
    substitui e a faixa mais comum do plano para o tipo dele. Assim um isolado
    não entra com a faixa de 8 a 12 do composto que ele trocou.
  - O número de séries é sempre o do dia, para a fase não ser desfeita.
- **Nenhum exercício sai do banco.** Quem deixa de estar num treino continua
  com o status que tem, para aparecer em "Fiz outro no lugar". `fora` só
  quando o aparelho não existe na academia (é o caso do
  `supino-inclinado-maquina`) ou quando ele pedir — nunca por sair de um
  treino. Quem saiu de um treino guarda `contaComo` apontando para quem ocupou
  o lugar dele: o histórico e as cargas continuam salvos, cada um no seu id
  (a carga do que saiu não vira carga do novo, que é outro aparelho).
  **Nenhum id é reaproveitado por outro exercício.**
- **Progressão** (`js/treino/progressao.js`): bateu o topo da faixa em todas
  as séries → sobe a carga no treino seguinte, no `incremento` do exercício.
  Não atingiu o mínimo em 2 sessões seguidas → mantém; na 3ª → baixa ~10%.
- **Dor articular / "Joelho incomodou":** encerra o exercício no dia e ele
  volta com ~15% menos carga.
- **Check-up médico** (Configurações): libera o intervalado nos dois planos.
- **Alternativa por exercício**, para quando o aparelho estiver ocupado, com
  carga própria.
- **Aba Exercícios**: lista o plano inteiro, feito ou não — os `liberado`, os
  `alternativa` (marcados como tal) e qualquer um com histórico, inclusive os
  que saíram. Quem já foi feito mostra a carga atual; quem não, a dose do
  plano. O mesmo vale para os aparelhos de cardio liberados.
- **Carga registrada por exercício** vale para qualquer ciclo e treino, dentro
  do perfil.
- **Ordem do rodízio** (`js/treino/regras-do-ciclo.js`): a ordem de
  `ciclo.treinos` é a ordem em que os treinos se repetem, e a tela Ciclo deixa
  arrastar os cartões para mudá-la. `ciclo.proximo` é a posição do próximo na
  fila; ao reordenar, ele é remapeado pelo id, para a lista nunca trocar
  sozinha qual treino vem agora. `definirProximo` é quem fura a fila.
- **Ordem dos exercícios no treino** (`js/treino/sessao.js`): `ordemDosCartoes`
  põe em cima o que já fechou (por `concluidoEm`) e embaixo o que falta (por
  `item.ordem`, que o arrasto grava). O arrasto das duas telas é o mesmo
  módulo, `js/ui/reordenar.js`: itens com `data-id`, pegador com
  `data-arrastar`, e a tela decide o que salvar ao soltar.
- **Dias a mais na semana**, constância, hábitos e cópia na planilha: iguais
  para os dois.
- **Backup em arquivo** (Configurações → Dados): baixa e restaura o `.json` de
  um plano, sem depender do Google. `ferramentas/baixar-planilha.mjs` faz o
  mesmo pelo computador, lendo direto da planilha. Ao restaurar, o app avisa
  quando os exercícios do arquivo parecem ser do outro plano.

## Convenções

- Textos da interface em português do Brasil, em "você": o mesmo texto serve
  para os dois perfis.
- **Nomes dos exercícios de polia:** o nome diz a posição da polia (alta, média
  ou baixa), o acessório quando há mais de uma opção (barra, corda,
  tornozeleira) e "um braço" quando é unilateral — "Tríceps na polia alta,
  corda", "Elevação lateral na polia baixa, um braço". Trocar o nome nunca
  troca o id: a carga e o histórico ficam no id.
- Não quebrar um plano ao mexer no outro: a lógica é compartilhada, os dados
  de cada plano são separados.
- Nada de dado pessoal (peso, medidas, metas) em arquivo versionado. Falta
  resolver um resto: o lembrete da passagem da 1ª fase, em
  `js/planos/hipertrofia/regras.js`, cita a meta de cintura. É texto que
  aparece na tela, então tirá-lo muda o app — decidir à parte se vale trocar
  por uma frase sem número.
- Ao terminar uma alteração, entregar o projeto completo organizado nas pastas
  (zip), não só os arquivos alterados.
