// Confere o treino de 5 dias do Bruno e a troca livre de exercício
// (docs/treino-5-dias.md).
//
//   node testes/conferir-5-dias.mjs [pasta-do-repo]
//
// Os testes 1, 2, 3, 4, 8 e 9 do documento:
//
//   1. o gerador monta exatamente as 5 tabelas da Parte A na Hipertrofia, na
//      ordem Empurrar · Puxar · Pernas · Superior · Inferior;
//   2. na Construção, os 3 primeiros compostos de cada treino com 1 série a
//      menos; na Readaptação, 2 séries em tudo;
//   3. volume da semana por músculo, pela tabela de contagem da Parte A;
//   4. nenhum treino tem, no mesmo treino, a alternativa de um dos seus
//      exercícios;
//   8. o ciclo ativo continua com os treinos de antes, e um ciclo novo de 5
//      dias sai com os treinos novos;
//   9. troca livre: o supino reto com barra trocado pelo supino na máquina.
//
// Só o plano de hipertrofia tem treino de 5 dias com pesos livres, então este
// teste roda só nele. Sai com código 1 se algo falhar.

import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const pasta = process.argv[2] ?? '.';

// js/perfil.js lê o perfil do localStorage quando carrega.
const guardado = new Map([['central-de-treino-perfil', 'hipertrofia']]);
globalThis.localStorage = {
  getItem: (chave) => guardado.get(chave) ?? null,
  setItem: (chave, valor) => guardado.set(chave, String(valor)),
  removeItem: (chave) => guardado.delete(chave),
};

const modulo = (caminho) => import(pathToFileURL(resolve(pasta, caminho)).href);

const { montarTreinos } = await modulo('js/treino/gerador.js');
const { iniciarSessao, trocarExercicio, opcoesDeTroca, finalizarSessao } = await modulo('js/treino/sessao.js');
const { prontidao } = await modulo('js/treino/prontidao.js');
const { migrarEstado } = await modulo('js/estado.js');
const { buscarExercicio } = await modulo('js/dados/exercicios.js');
const { regras } = await modulo('js/planos/index.js');
const { somarDias, hojeISO } = await modulo('js/util/datas.js');

const HOJE = hojeISO();
let falhas = 0;
let cenarios = 0;

function conferir(titulo, obtido, esperado) {
  cenarios += 1;
  if (obtido === esperado) return;
  falhas += 1;
  console.log(`  FALHA ${titulo}\n    esperado: ${esperado}\n    obtido:   ${obtido}`);
}

console.log(`\ntreino de 5 dias · hipertrofia · hoje ${HOJE}`);

// --- As 5 tabelas da Parte A, na Hipertrofia -----------------------------------

// [id, séries, mínimo, máximo] de cada linha, na ordem do documento.
const TABELAS = [
  ['Empurrar', 'cinco-empurrar', [
    ['supino-barra', 4, 6, 10],
    ['desenvolvimento-halteres', 3, 8, 12],
    ['crucifixo-polia', 4, 10, 15],
    ['elevacao-lateral', 4, 12, 15],
    ['triceps-polia', 4, 10, 15],
    ['crucifixo-inverso', 4, 12, 15],
    ['prancha', 3, 30, 45],
  ]],
  ['Puxar', 'cinco-puxar', [
    ['barra-fixa', 4, 8, 12],
    ['remada-curvada-barra', 4, 6, 10],
    ['rosca-direta', 4, 10, 15],
    ['triceps-acima-cabeca-polia', 3, 10, 15],
    ['elevacao-lateral-polia', 4, 12, 15],
    ['rosca-martelo', 3, 10, 15],
    ['abdominal-maquina', 3, 10, 15],
  ]],
  ['Pernas', 'cinco-pernas', [
    ['agachamento-smith', 4, 6, 10],
    ['stiff-smith', 4, 6, 10],
    ['elevacao-pelvica', 3, 8, 12],
    ['cadeira-extensora', 3, 10, 15],
    ['mesa-flexora', 4, 10, 15],
    ['panturrilha-pe', 5, 10, 15],
  ]],
  ['Superior', 'cinco-superior', [
    ['supino-inclinado-halteres', 4, 8, 12],
    ['remada-unilateral', 4, 8, 12],
    ['puxada-frente', 4, 8, 12],
    ['desenvolvimento-barra', 3, 8, 12],
    ['crucifixo-halteres', 3, 10, 15],
    ['elevacao-lateral', 4, 12, 15],
    ['triceps-corda', 4, 10, 15],
  ]],
  ['Inferior', 'cinco-inferior', [
    ['bulgaro-smith', 4, 8, 12],
    ['hack-machine', 4, 8, 12],
    ['elevacao-pelvica', 4, 8, 12],
    ['cadeira-flexora', 4, 10, 15],
    ['panturrilha-sentada', 5, 12, 15],
    ['abdominal-maquina', 4, 10, 15],
  ]],
];

const naHipertrofia = montarTreinos({ diasPorSemana: 5, fase: 'consolidacao' });

{
  conferir('1. a semana tem 5 treinos', naHipertrofia.length, 5);
  conferir('1. a ordem é Empurrar · Puxar · Pernas · Superior · Inferior',
    naHipertrofia.map((treino) => treino.nome).join(' · '),
    TABELAS.map(([nome]) => nome).join(' · '));

  for (const [posicao, [nome, chave, linhas]] of TABELAS.entries()) {
    const treino = naHipertrofia[posicao];
    conferir(`1. ${nome}: a chave do modelo`, treino?.modelo, chave);
    conferir(`1. ${nome}: quantos exercícios`, treino?.exercicios.length, linhas.length);
    for (const [ordem, [id, series, min, max]] of linhas.entries()) {
      const item = treino?.exercicios[ordem];
      conferir(`1. ${nome} ${ordem + 1}: o exercício`, item?.exercicioId, id);
      conferir(`1. ${nome} ${ordem + 1} (${id}): séries`, item?.series, series);
      conferir(`1. ${nome} ${ordem + 1} (${id}): faixa`, `${item?.alvo.min}–${item?.alvo.max}`, `${min}–${max}`);
    }
  }
}

// --- 2. Construção e Readaptação -----------------------------------------------

{
  const naConstrucao = montarTreinos({ diasPorSemana: 5, fase: 'construcao' });
  const naReadaptacao = montarTreinos({ diasPorSemana: 5, fase: 'adaptacao' });

  for (const [posicao, [nome]] of TABELAS.entries()) {
    const daHipertrofia = naHipertrofia[posicao].exercicios;
    const daConstrucao = naConstrucao[posicao].exercicios;
    let compostos = 0;
    const esperadas = daHipertrofia.map((item) => {
      const ehComposto = buscarExercicio(item.exercicioId)?.tipo === 'composto';
      const ganhou = ehComposto && compostos < regras.compostosQueGanhamSerie;
      if (ehComposto) compostos += 1;
      return item.series - (ganhou ? 1 : 0);
    });
    conferir(`2. ${nome}: na Construção, 1 série a menos nos 3 primeiros compostos`,
      daConstrucao.map((item) => item.series).join(' '), esperadas.join(' '));
    conferir(`2. ${nome}: na Construção, as faixas voltam para as da linha`,
      daConstrucao.every((item) => item.alvo.min !== 6), true);
    conferir(`2. ${nome}: na Readaptação, 2 séries em tudo`,
      naReadaptacao[posicao].exercicios.every((item) => item.series === 2), true);
  }
}

// --- 3. Volume da semana por músculo -------------------------------------------

// Tabela "Contagem de séries" da Parte A: a série conta 1 no músculo principal
// e 0,5 em cada secundário.
const CONTAGEM = {
  'supino-barra': { peito: 1, triceps: 0.5 },
  'supino-inclinado-halteres': { peito: 1, triceps: 0.5 },
  'crucifixo-polia': { peito: 1 },
  'crucifixo-halteres': { peito: 1 },
  'desenvolvimento-halteres': { ombroAnterior: 1, ombroLateral: 0.5, triceps: 0.5 },
  'desenvolvimento-barra': { ombroAnterior: 1, ombroLateral: 0.5, triceps: 0.5 },
  'barra-fixa': { costas: 1, biceps: 0.5 },
  'puxada-frente': { costas: 1, biceps: 0.5 },
  'remada-curvada-barra': { costas: 1, biceps: 0.5, ombroPosterior: 0.5 },
  'remada-unilateral': { costas: 1, biceps: 0.5, ombroPosterior: 0.5 },
  'elevacao-lateral': { ombroLateral: 1 },
  'elevacao-lateral-polia': { ombroLateral: 1 },
  'crucifixo-inverso': { ombroPosterior: 1 },
  'rosca-direta': { biceps: 1 },
  'rosca-martelo': { biceps: 1 },
  'triceps-polia': { triceps: 1 },
  'triceps-corda': { triceps: 1 },
  'triceps-acima-cabeca-polia': { triceps: 1 },
  'agachamento-smith': { quadriceps: 1, gluteo: 0.5 },
  'hack-machine': { quadriceps: 1, gluteo: 0.5 },
  'bulgaro-smith': { quadriceps: 1, gluteo: 0.5 },
  'stiff-smith': { posterior: 1, gluteo: 0.5 },
  'elevacao-pelvica': { gluteo: 1, posterior: 0.5 },
  'mesa-flexora': { posterior: 1 },
  'cadeira-flexora': { posterior: 1 },
  'cadeira-extensora': { quadriceps: 1 },
  'panturrilha-pe': { panturrilha: 1 },
  'panturrilha-sentada': { panturrilha: 1 },
  'prancha': { abdomen: 1 },
  'abdominal-maquina': { abdomen: 1 },
};

// Metas do documento. O ombro anterior não tem meta: só os supinos e os
// desenvolvimentos já somam cerca de 10 séries.
const METAS = {
  peito: [15, 20], costas: [15, 20], ombroLateral: [15, 20], biceps: [15, 20], triceps: [15, 20],
  quadriceps: [15, 20], posterior: [15, 20], gluteo: [15, 20],
  panturrilha: [10, 14], abdomen: [10, 14],
  ombroPosterior: [8, Infinity],
};

{
  const total = {};
  for (const treino of naHipertrofia) {
    for (const item of treino.exercicios) {
      const conta = CONTAGEM[item.exercicioId];
      conferir(`3. ${item.exercicioId} está na tabela de contagem`, Boolean(conta), true);
      for (const [musculo, peso] of Object.entries(conta ?? {})) {
        total[musculo] = (total[musculo] ?? 0) + item.series * peso;
      }
    }
  }
  for (const [musculo, [minimo, maximo]] of Object.entries(METAS)) {
    const series = total[musculo] ?? 0;
    conferir(`3. ${musculo}: ${series} séries, meta ${minimo}${maximo === Infinity ? '+' : `–${maximo}`}`,
      series >= minimo && series <= maximo, true);
  }
}

// --- 4. Nenhuma alternativa no mesmo treino ------------------------------------

{
  for (const treino of naHipertrofia) {
    const noTreino = new Set(treino.exercicios.map((item) => item.exercicioId));
    const repetidas = treino.exercicios
      .map((item) => buscarExercicio(item.exercicioId)?.alternativa)
      .filter((id) => id && noTreino.has(id));
    conferir(`4. ${treino.nome}: nenhuma alternativa dos seus exercícios está no treino`,
      repetidas.join(', ') || 'nenhuma', 'nenhuma');
  }
}

// --- Estados de teste ----------------------------------------------------------

// Um ciclo de 5 dias com as sessões de "semanas" semanas seguidas, todas com as
// repetições no topo da faixa. "trocarSempre" faz o exercício da posição dada do
// 1º treino sair no lugar de outro, como a troca livre faz.
function cicloDe5({ semanas = 4, fase = 'consolidacao', treinos, trocarSempre = null, comBase = true } = {}) {
  const inicio = somarDias(HOJE, -(semanas * 7 - 1));
  const osTreinos = treinos ?? montarTreinos({ diasPorSemana: 5, fase });
  const sessoes = [];
  let ordem = 0;
  for (let semana = 0; semana < semanas; semana += 1) {
    for (let d = 0; d < osTreinos.length; d += 1) {
      const treino = osTreinos[ordem % osTreinos.length];
      sessoes.push({
        id: `sessao_${ordem}`,
        treinoId: treino.id,
        data: somarDias(inicio, semana * 7 + d),
        proximoAntes: ordem % osTreinos.length,
        series: treino.exercicios.map((item, i) => {
          const trocou = trocarSempre && treino.id === osTreinos[0].id && i === trocarSempre.ordem;
          const exercicioId = trocou ? trocarSempre.para : item.exercicioId;
          return {
            exercicioId,
            alvo: item.alvo,
            ...(trocou && comBase ? { base: item.exercicioId } : {}),
            series: Array.from({ length: item.series }, () => ({ carga: 20 + semana * 2.5, reps: item.alvo.max })),
          };
        }),
      });
      ordem += 1;
    }
  }
  return {
    id: 'ciclo_1', status: 'ativo', inicio, inicioDaFase: inicio, fim: null, diasPorSemana: 5,
    fase, local: 'academia', treinos: osTreinos, proximo: ordem % osTreinos.length, sessoes, extras: [],
  };
}

const estadoCom = (ciclo) => ({
  versao: 6, revisao: 1, cicloAtivoId: ciclo.id, ciclos: [ciclo],
  progressao: {}, progressaoCardio: {}, habitos: [],
  habitoTreinos: { meta: { vezes: 3, periodo: 'semana' } }, configuracoes: {}, sessaoEmAndamento: null,
});

// --- 8. O ciclo ativo não é remontado -------------------------------------------

{
  // Um ciclo salvo com a divisão antiga de 5 dias (Superior A, Inferior A,
  // Empurrar B, Puxar B e Pernas B), que não existe mais na opção de 5 dias.
  const antigos = ['superior-a', 'inferior-a', 'empurrar-b', 'puxar-b', 'pernas-b'];
  const ciclo = cicloDe5({ semanas: 1 });
  ciclo.treinos = ciclo.treinos.map((treino, i) => ({ ...treino, modelo: antigos[i] }));
  const migrado = migrarEstado(estadoCom(ciclo));
  conferir('8. a migração aceita o estado', Boolean(migrado), true);
  conferir('8. o ciclo ativo continua com os treinos de antes',
    migrado.ciclos[0].treinos.map((treino) => treino.modelo).join(' '), antigos.join(' '));
  conferir('8. um ciclo novo de 5 dias sai com os treinos novos',
    montarTreinos({ diasPorSemana: 5, fase: 'consolidacao' }).map((treino) => treino.modelo).join(' '),
    TABELAS.map(([, chave]) => chave).join(' '));
}

// --- 9. Troca livre: supino reto com barra pelo supino na máquina ---------------

{
  const estado = estadoCom(cicloDe5({ semanas: 1 }));
  const sessao = iniciarSessao(estado, estado.ciclos[0].treinos[0].id);
  conferir('9. o 1º exercício do Empurrar é o supino reto com barra', sessao.itens[0].exercicioId, 'supino-barra');

  const opcoes = opcoesDeTroca(sessao, 0);
  const todos = opcoes.secoes.flatMap((secao) => secao.itens.map((exercicio) => exercicio.id));
  conferir('9. a alternativa do plano vem primeiro', opcoes.alternativa?.id, 'supino-smith');
  conferir('9. a alternativa não se repete nas seções', todos.includes('supino-smith'), false);
  conferir('9. o supino na máquina aparece', todos.includes('supino-maquina'), true);
  conferir('9. a 1ª seção é a do grupo de quem sai', opcoes.secoes[0]?.nome, 'Peito');
  conferir('9. o crucifixo na polia média, que já está no treino, não aparece',
    todos.includes('crucifixo-polia'), false);
  conferir('9. nenhum "fora" aparece', todos.some((id) => buscarExercicio(id)?.status === 'fora'), false);
  conferir('9. o supino reto com halteres, que saiu do plano, aparece', todos.includes('supino-halteres'), true);

  const trocou = trocarExercicio(estado, sessao, 0, 'supino-maquina');
  conferir('9. a troca acontece', trocou, true);
  conferir('9. o cartão passa a ser do supino na máquina', sessao.itens[0].exercicioId, 'supino-maquina');
  conferir('9. o exercício do plano fica guardado', sessao.itens[0].base, 'supino-barra');
  conferir('9. as séries continuam as do dia', sessao.itens[0].series.length, 4);
  // A faixa é a da linha do plano do exercício que entra (doseSugerida), e não
  // a de quem saiu: é o que impede um isolado de herdar a faixa de um composto.
  conferir('9. a faixa é a do plano para quem entrou', `${sessao.itens[0].alvo.min}–${sessao.itens[0].alvo.max}`, '8–12');

  for (const item of sessao.itens) {
    for (const serie of item.series) Object.assign(serie, { feita: true, carga: 30, reps: item.alvo.max });
  }
  finalizarSessao(estado);
  conferir('9. a carga fica no supino na máquina', Boolean(estado.progressao['supino-maquina']), true);
  conferir('9. e não no supino reto com barra', Boolean(estado.progressao['supino-barra']), false);
  const registro = estado.ciclos[0].sessoes.at(-1).series[0];
  conferir('9. o registro guarda o exercício do plano', registro.base, 'supino-barra');

  const depois = iniciarSessao(estado, estado.ciclos[0].treinos[0].id);
  conferir('9. a sessão seguinte volta com o supino reto com barra', depois.itens[0].exercicioId, 'supino-barra');
}

// A prontidão conta o treino como prática do exercício do plano. O cenário é da
// Construção, porque a Hipertrofia não passa por prontidão: ela acaba por
// cansaço, e não pelos 5 critérios.
{
  const trocarSempre = { ordem: 0, para: 'supino-maquina' };
  const naConstrucao = { semanas: 4, fase: 'construcao', trocarSempre };
  const comTroca = prontidao(estadoCom(cicloDe5(naConstrucao)), HOJE);
  const pratica = comTroca.criterios.find((item) => item.id === 'pratica');
  conferir('9. a troca conta como prática do supino reto com barra', pratica?.ok, true);

  // Sem o campo "base" (sessões salvas antes desta versão), ela não conta: é
  // exatamente o que o campo resolve.
  const semBase = prontidao(estadoCom(cicloDe5({ ...naConstrucao, comBase: false })), HOJE);
  const semPratica = semBase.criterios.find((item) => item.id === 'pratica');
  conferir('9. sem o campo "base", a prática do supino reto com barra fica zerada', semPratica?.ok, false);
  conferir('9. e o que falta é justamente ele', semPratica?.texto, 'Supino reto com barra: 0 de 3');
}

console.log(falhas === 0
  ? `\nTreino de 5 dias: ${cenarios} conferências, tudo certo.`
  : `\nTreino de 5 dias: ${falhas} de ${cenarios} conferências falharam.`);
process.exit(falhas === 0 ? 0 : 1);
