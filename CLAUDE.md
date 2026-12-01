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
  inteiro; 4 dias inferior/superior; 5 dias superior/inferior mais
  empurrar/puxar/pernas; 6 dias empurrar/puxar/pernas 2x. A sequência roda;
  treino perdido é o próximo (não pula).
- **Fases:** Readaptação (2 séries, esforço 7), Construção (3 séries, esforço
  8), Hipertrofia (3 a 4 séries nos 3 primeiros compostos, esforço 8 a 9) e
  semana de alívio (metade das séries). Quanto cada uma dura, ver "Fases por
  prontidão".
- **Só máquinas, smith e polia:** nada de halter nem barra livre. O smith
  conta como máquina, porque a barra corre guiada.
- **Exercícios que só entram na Construção:** búlgaro no smith, supino no
  smith e barra fixa assistida. Quem decide quando eles entram é a fase, pelo
  campo `semana5` em `modelos.js` (o nome ficou da época em que a fase vinha
  da semana do ciclo).
- **Faixas:** compostos 8 a 12, isolados 10 a 15.
- **Tiros:** 1 min forte e 2 min caminhando, de 6 a 8, da Construção em
  diante, 1 vez por semana e nunca em dia de perna; com 1 a 3 dias vão para a
  caminhada longa. Na Hipertrofia, um 2º dia de tiros.
- **Aquecimento** (`js/treino/aquecimento.js`): séries extras antes das
  válidas, que continuam com 100% da carga.
  - Só no 1º composto de cada região (inferior e superior) do treino do dia.
    Muda conforme o treino e a fase. Isolados não aquecem.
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
  escolhida**. Ela acaba quando os 5 critérios fecham: tempo mínimo na fase,
  prática (cada exercício feito N vezes), cargas (firmes na Adaptação, subindo
  na Construção), nenhuma dor articular nas últimas 2 semanas e 80% de
  constância nas 2 últimas semanas. Os números são de cada plano, no objeto
  `prontidao` de `js/planos/<perfil>/regras.js`; o motor só faz a conta.
  - A **3ª fase** não passa por prontidão: a semana leve entra por cansaço
    depois de 3 semanas (2 exercícios com a carga baixada ou dor), ou ao
    completar 6. A **semana leve** fecha com 7 dias.
  - Mais de 14 dias sem treinar volta à 1ª fase, marcada como **retorno**, com
    tempo mínimo e prática menores (`ciclo.retorno`).
  - A fase pode atravessar ciclos (mudar os dias por semana não a reinicia):
    por isso ela tem o próprio início, em `ciclo.inicioDaFase`.
  - **Fase travada** (2 semanas além do mínimo): o Início destaca o que falta,
    com a dica do plano.
  - A pessoa pode avançar antes da hora; o app só mostra um aviso.
  - Detalhes e os critérios em tabela: `docs/fases-e-maquinas.md`.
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
  outro no lugar" abre a lista do plano inteiro (liberados e alternativas);
  "Aparelho ocupado?" continua como atalho para a alternativa. "Fiz mais um
  exercício" acrescenta um que não estava no treino, marcado com `aMais` e com
  um botão para tirar. A troca só vale antes da 1ª série válida.
  - A dose de quem entra vem de `doseSugerida` (`js/treino/gerador.js`): a
    linha do plano em que ele aparece; se não aparece, as séries de quem ele
    substitui e a faixa mais comum do plano para o tipo dele. Assim um isolado
    não entra com a faixa de 8 a 12 do composto que ele trocou.
  - O número de séries é sempre o do dia, para a fase não ser desfeita.
- **Exercício que sai do plano** fica com `status: 'fora'` e `contaComo`
  apontando para quem ocupou o lugar dele. O histórico e as cargas continuam
  salvos, e os treinos antigos contam como prática do novo (mas não como carga
  dele, que é de outro aparelho). **Nenhum id é reaproveitado por outro
  exercício.**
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
- Não quebrar um plano ao mexer no outro: a lógica é compartilhada, os dados
  de cada plano são separados.
- Nada de dado pessoal (peso, medidas, metas) em arquivo versionado. Falta
  resolver um resto: o lembrete da passagem da 1ª fase, em
  `js/planos/hipertrofia/regras.js`, cita a meta de cintura. É texto que
  aparece na tela, então tirá-lo muda o app — decidir à parte se vale trocar
  por uma frase sem número.
- Ao terminar uma alteração, entregar o projeto completo organizado nas pastas
  (zip), não só os arquivos alterados.
