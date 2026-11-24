# Unificar os sistemas da Talita e do Bruno num site só

Documento de trabalho para o Claude Code. Leia inteiro antes de começar.

## Objetivo

Hoje existem dois sites quase iguais:

| Repositório | Endereço | Plano |
|---|---|---|
| `BrunoDeSP/CentralDeTreino` | `brunodesp.github.io/CentralDeTreino/` | Talita (emagrecimento) |
| `BrunoDeSP/Treino-Pessoal` | `brunodesp.github.io/Treino-Pessoal/` | Bruno (hipertrofia) |

Toda correção precisa ser feita duas vezes. A meta é **um código, um endereço e dois perfis**:

- O repositório que fica é o **CentralDeTreino**, porque é o endereço que a Talita já usa e instalou no celular.
- O motor (gerador, regras do ciclo, sessão e telas) vem do **Treino-Pessoal**, que é a versão mais nova. Ele já tem o aquecimento em séries, os exercícios que entram na semana 5, as séries a mais e os treinos identificados por chave.
- Cada plano fica na sua pasta: `js/planos/talita/` e `js/planos/bruno/`.
- Cada celular escolhe o perfil uma vez. Cargas, ciclos, hábitos e a conexão com a planilha ficam separados por perfil.

### Regra principal: nada muda para nenhum dos dois

A unificação é só uma reorganização. Depois dela, cada perfil tem que montar exatamente os mesmos treinos, séries, intervalados e textos que o site dele monta hoje. Melhorias ficam para depois e, se aparecer alguma vontade de mudar comportamento, anote no fim do trabalho em vez de mudar. A seção "Testes" explica como provar isso.

## Como preparar o Claude Code

Clone os dois repositórios lado a lado:

```
treino/
  CentralDeTreino/   ← onde o trabalho acontece (crie uma branch, ex.: unificar-perfis)
  Treino-Pessoal/    ← só leitura, fonte do motor e do plano do Bruno
```

Abra o Claude Code dentro de `CentralDeTreino` liberando a pasta vizinha: `claude --add-dir ../Treino-Pessoal`. Coloque este arquivo em `CentralDeTreino/docs/unificar-perfis.md`.

## O que diverge hoje (levantado em 23/11/2026)

Arquivos idênticos nos dois: `index.html`, `manifest.webmanifest`, `apps-script/Codigo.gs`, `js/app.js`, `js/config.js`, `js/estado.js`, toda a pasta `js/armazenamento/`, `js/habitos/`, `js/util/`, `js/ui/` (menos `componentes.js`) e as telas, menos `telas/sessao.js`.

Diferenças:

| Arquivo | Tipo de diferença |
|---|---|
| `js/dados/exercicios.js` | Bancos diferentes. Os mesmos ids existem nos dois com dica, alternativa, status e incremento diferentes (ex.: `agachamento-banco` é liberado na Talita e "fora" no Bruno). Cada plano precisa do próprio banco. |
| `js/dados/modelos.js` | Formatos diferentes. Talita: treinos por letra (`CORPO_INTEIRO.A`, `DIVIDIDO.A`…), com `divisao` e linhas `so4`. Bruno: treinos por chave (`TREINOS['inteiro-a']`), com `nome`, `foco`, `cardio`, `ritmo` e `semana5`, e `OPCOES` com `intervaladoExtra` e `maisSeries`. |
| `js/dados/regioes.js` | Tipos de cardio (Talita começa pela bike e tem o dia `core`; Bruno começa pela esteira) e `INTERVALADO` (Talita 30 s forte e 90 s leve, de 6 a 10 tiros; Bruno 60 s e 120 s, de 6 a 8). |
| `js/treino/gerador.js` | Motor do Bruno reescrito para chaves, letras pela posição, aquecimento, `semana5`, `maisSeries`, tiros só na Construção e na Hipertrofia, 3 compostos principais. |
| `js/treino/regras-do-ciclo.js` | `item.id` virou `item.grupo` nos dias a mais, o teste do intervalado livre ficou mais simples e os lembretes do próximo ciclo são de cada plano. |
| `js/treino/sessao.js`, `js/telas/sessao.js`, `js/ui/componentes.js`, `css/estilos.css` | Séries de aquecimento (só existem no Bruno) e o texto do aquecimento geral. |
| `js/treino/aquecimento.js` | Só existe no Bruno. |
| `sw.js` | Nome do cache e o `aquecimento.js` na lista. |
| `CLAUDE.md`, `docs/treino-hipertrofia-bruno.md`, `.claude/launch.json` | Só existem no Bruno. |

**Cuidado que já existe hoje:** os dois sites estão no mesmo domínio (`brunodesp.github.io`). Por isso eles dividem o mesmo `localStorage` e usam as mesmas chaves (`central-de-treino` e `central-de-treino-planilha`). Se um celular abrir os dois sites, os dois leem os mesmos dados. A migração abaixo aproveita isso: no celular de cada um, os dados antigos já estão visíveis no endereço novo.

## Passo a passo

### 1. Trazer o motor do Bruno

Copie para o `CentralDeTreino` tudo do `Treino-Pessoal`, menos `.git` (inclusive `CLAUDE.md`, `docs/` e `.claude/`). Ao fim deste passo, o repositório da Talita roda o plano do Bruno. É temporário: o passo 3 devolve o plano dela.

Antes de copiar, gere a **referência da Talita** (ver "Testes"), porque depois os arquivos originais dela são sobrescritos. Gere a do Bruno também.

### 2. Perfil ativo e chaves separadas

Crie `js/perfil.js`:

- `PERFIS = { talita: { nome: 'Talita' }, bruno: { nome: 'Bruno' } }`.
- `perfilAtual()` lê `localStorage['central-de-treino-perfil']` uma vez, quando o módulo carrega. Use `globalThis.localStorage?.` para o módulo também rodar no Node, nos testes.
- `chaveDoEstado()` devolve `central-de-treino:<perfil>` e `chaveDaPlanilha()` devolve `central-de-treino-planilha:<perfil>`.
- `escolherPerfil(id)` grava o perfil, faz a migração do passo 6 e chama `location.reload()`.

Ajuste `js/armazenamento/local.js` (`CHAVE`) e `js/armazenamento/sincronizacao.js` (`CHAVE_LOCAL`) para usar essas funções. Atenção: `sincronizacao.js` lê a conexão no carregamento do módulo (`let conexao = lerConexao()`). Isso funciona porque o perfil só muda com o recarregamento da página. Nunca troque de perfil sem recarregar.

### 3. Planos em pastas

```
js/planos/
  index.js          escolhe o plano pelo perfilAtual()
  talita/  exercicios.js  modelos.js  regioes.js  regras.js
  bruno/   exercicios.js  modelos.js  regioes.js  regras.js
```

- **Bruno:** mova os `js/dados/*.js` atuais (que vieram do Treino-Pessoal) para `js/planos/bruno/` sem mudar o conteúdo. Crie o `regras.js` dele (passo 4).
- **Talita:** pegue os `js/dados/*.js` originais do CentralDeTreino (no histórico do git: `git show HEAD:js/dados/modelos.js`) e coloque em `js/planos/talita/`. `exercicios.js` e `regioes.js` entram sem mudança. `modelos.js` precisa ser convertido para o formato por chave do Bruno, conforme a tabela abaixo.
- **Fachadas:** `js/dados/exercicios.js`, `modelos.js` e `regioes.js` continuam existindo e reexportam os mesmos nomes de hoje a partir do plano ativo (ex.: `export const OPCOES = plano.modelos.OPCOES`, `export function buscarExercicio(id) { … }`). Assim as telas e o armazenamento não mudam os imports. Como o perfil só muda com recarregamento, constantes simples bastam.

**Conversão do `modelos.js` da Talita.** Os nomes, focos, séries, faixas e linhas `so4` continuam iguais. Só muda a forma:

| Hoje | Chave | `letra` | `nome` | `foco` | Extras |
|---|---|---|---|---|---|
| `CORPO_INTEIRO.A` | `inteiro-a` | A | Treino A | Corpo inteiro | |
| `CORPO_INTEIRO.B` | `inteiro-b` | B | Treino B | Corpo inteiro | |
| `CORPO_INTEIRO.C` | `inteiro-c` | C | Treino C | Corpo inteiro | |
| `DIVIDIDO.A` | `inferior-a` | A | Treino A | Inferior A: pernas e glúteo | |
| `DIVIDIDO.B` | `superior-a` | B | Treino B | Superior A: costas, peito e braço | |
| `DIVIDIDO.C` | `inferior-b` | C | Treino C | Inferior B: posterior e glúteo | |
| `DIVIDIDO.D` | `superior-b` | D | Treino D | Superior B: costas, peito e ombro | |
| `DIVIDIDO.E` | `cardio-core` | E | Treino E | Cardio + core | dia de cardio, `minutos: [40, 45]` |
| `DIVIDIDO.F` | `cardio-longo` | F | Treino F | Cardio longo | dia de cardio, `minutos: [45, 55]` |

- `OPCOES`: a `sequencia` passa a usar as chaves (5 dias = `inferior-a, superior-a, cardio-core, inferior-b, superior-b`; 6 dias = isso + `cardio-longo`). `intervalado`: 2 dias `inteiro-b`, 3 dias `inteiro-c`, de 4 a 6 dias `superior-b`. `intervaladoExtra: 'cardio-core'` em 5 e 6 dias. `maisSeries: 0` em todas. Tempo, cardio, nome e descrição continuam iguais. O campo `divisao` sai.
- `DIAS_A_MAIS`: 1 dia `[inteiro-b, inteiro-c, inteiro-a, inteiro-b, cardio-longo]`; 2 dias `[inteiro-c, inteiro-a, inteiro-b, cardio-longo]`; 3 dias `[grupo inferior, grupo superior, cardio-longo]`; 4 dias `[cardio-core, cardio-longo]`; 5 dias `[cardio-longo]`; 6 dias `[]`.
- `GRUPOS_A_MAIS`: mesmo formato do Bruno (`{ nome, chaves }`), mais o que hoje está em `DIVIDIDO_A_MAIS`. Inferior: letra **I**, "Inferior A" com o foco "Pernas e glúteo" e "Inferior B" com "Posterior e glúteo". Superior: letra **S**, "Superior A" com "Costas, peito e braço" e "Superior B" com "Costas, peito e ombro". Sugestão de campo: `comoExtra: { 'inferior-a': { letra: 'I', nome: 'Inferior A', foco: 'Pernas e glúteo' }, … }`.
- `DIAS_DE_CARDIO`: as chaves passam a ser `cardio-core` e `cardio-longo`, com os mesmos `chave`, `minutos`, `primeiro` e `como`.
- Na tela Ciclo, a ordem dos dias a mais da Talita mostra hoje "Cardio + core" e "Cardio longo", não "Treino E" e "Treino F". Mantenha isso com um campo como `rotuloNaOrdem` no modelo.

### 4. O que muda de um plano para o outro (`regras.js`)

Tudo o que hoje é diferente no motor vira uma opção do plano. Os valores abaixo reproduzem o comportamento atual de cada site:

| Opção | Talita | Bruno | Onde é usada |
|---|---|---|---|
| `compostosQueGanhamSerie` (na Consolidação/Hipertrofia, +1 série) | 2 | 3 | `seriesDaFase` em `gerador.js` |
| `fasesComTiros` | adaptacao, construcao, consolidacao | construcao, consolidacao | `aceitaTiros` em `gerador.js` |
| `tirosNoCardioLongo` (dia a mais de cardio longo pode levar os tiros) | não | sim | `naCaminhada` em `montarExtra` |
| `aquecimentoEmSeries` | não | sim | `gerador.js`, `treino/sessao.js` (`montarItens`), `componentes.js` |
| `textoDoAquecimento` | o texto atual da Talita (bike leve, mobilidade de quadril e tornozelo e uma série leve do primeiro exercício) | o texto atual do Bruno | `orientacoes` em `telas/sessao.js` |
| `cardioPadrao` | `bicicleta` | `esteira` | `cardioInicial` em `treino/sessao.js` |
| `lembretesDoProximoCiclo(anterior, fase)` | as 3 frases atuais da Talita (check-up ao sair da Adaptação; bioimpedância da semana 8 e sugestão de 4 dias; bioimpedância antes da nova rodada) | as frases atuais do Bruno | `sugerirProximoCiclo` em `regras-do-ciclo.js` |

As frases exatas estão nas versões de `regras-do-ciclo.js` de cada repositório, perto da linha 240.

O check-up médico e o botão "Joelho incomodou" funcionam igual nos dois sites hoje. Ficam compartilhados, sem opção.

### 5. Ajustes no motor (a partir do código do Bruno)

Em `js/treino/gerador.js`:

1. **Letra e id do treino:** usar `modelo.letra` quando existir (Talita); se não existir, a letra pela posição (Bruno). Nos dias a mais por grupo, `comoExtra` tem prioridade (I e S da Talita). Assim os treinos da Talita continuam com os ids A, B, E, C, D e F e as mesmas cores de anilha.
2. **Linhas `so4`:** `montarConteudo` recebe `versao` e tira as linhas com `so4` quando `versao >= 5`. Nos treinos da semana, `versao` é o número de dias. Nos dias a mais por grupo, é 4. Nos outros dias a mais, é o total da semana (regra atual da Talita). O plano do Bruno não tem `so4`, então nada muda para ele.
3. **Minutos de cardio:** `diaDeCardio?.minutos ?? modelo?.cardio ?? OPCOES[dias]?.cardio ?? [10, 20]`.
4. **Séries por fase:** `principal = composto && compostos < regras.compostosQueGanhamSerie`.
5. **Tiros nos treinos da semana:** `fasesComTiros.includes(fase) && (chave === opcao.intervalado || (fase === 'consolidacao' && chave === opcao.intervaladoExtra))`.
6. **Tiros nos dias a mais:** `fasesComTiros.includes(fase) && ((intervaladoLivre && (opcaoDoTotal?.intervalado === chave || (regras.tirosNoCardioLongo && DIAS_DE_CARDIO[chave]))) || (fase === 'consolidacao' && chave === opcaoDoTotal?.intervaladoExtra))`. É a regra da Talita escrita com chaves. Para o Bruno dá o mesmo resultado que a regra atual dele em todas as combinações das tabelas; o teste de referência confirma.
7. **Aquecimento em séries:** só marcar `item.aquecer` quando `regras.aquecimentoEmSeries`.
8. **`ordemDosDiasAMais`:** `rotuloNaOrdem` do modelo, quando existir.

Em `js/treino/regras-do-ciclo.js`, os lembretes vêm de `regras.lembretesDoProximoCiclo`. A contagem dos grupos (`item.grupo`) e o intervalado livre ficam como estão no Bruno.

Em `js/treino/sessao.js` e `js/telas/sessao.js`, o aquecimento em séries e o texto do aquecimento geral seguem `regras.js`. Treinos e sessões antigos salvos sem `aquecimento` já funcionam (`listaDeSeries` usa `?? []`).

### 6. Primeira abertura e migração dos dados

Em `js/app.js`, antes de `carregarEstado()`: se não houver perfil escolhido, mostre a tela **"Quem está treinando?"** com um botão para cada perfil e não carregue o estado nem a sincronização. Pode ser uma rota própria (ex.: `#/perfil`) sem a barra de abas.

Ao escolher um perfil:

1. Se existirem as chaves antigas (`central-de-treino` e `central-de-treino-planilha`) e as chaves novas do perfil escolhido estiverem vazias, copie as antigas para as novas.
2. Leia de volta e confira que o JSON é igual. Só depois apague as chaves antigas. Se a conferência falhar, não apague nada e avise.
3. Se as chaves novas do perfil já tiverem dados, não sobrescreva. Mantenha as antigas e avise que existem dados antigos não migrados.
4. Grave o perfil e recarregue.

A conexão com a planilha vai junto com o mesmo `dispositivo`. Assim a planilha continua reconhecendo o celular como dono da cópia, e não aparece o bloqueio de "outro aparelho".

**Evitar escolher o perfil errado:** quando houver dados antigos, sugira o perfil pelo histórico. Conte quantos ids de `progressao` e das sessões só existem como `liberado` no banco da Talita e quantos só no do Bruno (ex.: `agachamento-banco` e `cadeira-abdutora` contra `agachamento-goblet` e `leg-press`). Deixe o perfil sugerido marcado, com a frase "Os dados deste celular parecem ser do treino da Talita". A escolha continua sendo da pessoa.

### 7. Configurações

Novo cartão **Perfil** nas Configurações: mostra quem está usando e tem o botão "Trocar de perfil". A confirmação deve explicar que os dados de cada perfil ficam separados neste celular e que cada perfil tem a própria planilha. Trocar não apaga nada.

"Apagar os dados" apaga só o perfil atual.

### 8. Service worker, docs e limpeza

- `sw.js`: suba o nome do cache (ex.: `central-de-treino-v11`) e coloque todos os arquivos novos em `ARQUIVOS` (`js/perfil.js`, `js/planos/**`, `js/treino/aquecimento.js`).
- `CLAUDE.md`: reescreva para os dois perfis: a estrutura de `js/planos/`, a regra de que cada plano tem o próprio banco de exercícios e as opções de `regras.js`. A seção de regras do Bruno continua. Crie a seção equivalente da Talita a partir do código dela, porque não existe `.md` do plano dela.
- `README.md`: junte os dois. Conteúdo comum uma vez só, e uma seção "O plano dentro do app" para cada perfil.
- O repositório é público? Se for, lembre que `docs/treino-hipertrofia-bruno.md` tem dados pessoais (peso, cintura e metas).

## Testes

### Referência dos treinos (o mais importante)

Antes de mexer em qualquer coisa, em **cada** repositório original, rode um script Node (Node 22 ou mais novo importa esses `.js` direto) que importa `js/treino/gerador.js` e grava em JSON:

- `montarTreinos({ diasPorSemana, fase })` para 1 a 6 dias e as 4 fases;
- `montarExtra(...)` para cada número de dias, cada `posicao` da lista de dias a mais, `vezesDoGrupo` 0 e 1, `intervaladoLivre` verdadeiro e falso e as 4 fases;
- `resumoDoModelo` e `ordemDosDiasAMais` para 1 a 6 dias.

Salve em `testes/referencia-talita.json` e `testes/referencia-bruno.json`.

Depois da unificação, gere o mesmo JSON com cada perfil ativo (no Node, crie um `globalThis.localStorage` falso com o perfil antes do `import()` dinâmico) e compare. **Tem que dar igual.** As únicas diferenças aceitas:

- campos novos: `modelo` nos treinos da Talita e `nome` nos treinos do `resumoDoModelo` da Talita;
- `extra.origem` da Talita passa a ser a chave (ex.: `inferior-a` no lugar de `A`), e `extra.divisao` sai.

Qualquer outra diferença é erro de conversão.

### No navegador (`python3 -m http.server 8765`, já em `.claude/launch.json`)

Teste com largura de celular, nos temas claro e escuro:

1. **Celular novo:** aparece "Quem está treinando?". Escolha Talita, crie um ciclo de 3 dias e confira os treinos A, B e C de corpo inteiro com intervalado no C. Troque para Bruno nas Configurações: ciclo vazio, plano dele. Volte para Talita: o ciclo dela continua lá.
2. **Celular da Talita com dados antigos:** grave no `localStorage` o estado antigo dela (pode vir do backup da planilha) com a conexão. Abra o site: a sugestão é Talita. Escolha. Confira o ciclo ativo, as cargas, os hábitos e o treino em andamento (se tiver). Confira também que a planilha aparece como conectada e "em dia", sem bloqueio de outro aparelho, e que as chaves antigas sumiram.
3. **O mesmo com o estado do Bruno:** a sugestão é Bruno, e o aquecimento em séries aparece no 1º composto de cada região.
4. **Talita:** com 5 dias na Consolidação, o Cardio + core tem intervalado. O botão do joelho aparece nos exercícios de perna. As anilhas I e S aparecem nos dias a mais de 3 dias. Não aparecem séries de aquecimento.
5. **Offline:** depois da primeira visita, o app abre sem internet nos dois perfis.

## Depois de subir (o que o Bruno faz)

1. Suba a branch no `CentralDeTreino` e espere o GitHub Pages atualizar.
2. **Celular da Talita:** abrir o app de sempre, escolher Talita e conferir se o ciclo e a planilha estão em dia. Nada mais muda para ela.
3. **Seu celular:** abrir `brunodesp.github.io/CentralDeTreino/` e escolher Bruno. Os seus dados aparecem, porque o domínio é o mesmo. Confira a planilha e instale de novo na tela inicial. Remova o ícone antigo.
4. **Treino-Pessoal:** troque o `index.html` por uma página simples, sem o app, com um link para o endereço novo. Depois arquive o repositório. Não use mais o site antigo: ele não acharia os dados (que agora estão nas chaves novas) e começaria vazio.
