// Confere a prontidão: quando a fase acaba (Parte A de docs/fases-e-maquinas.md).
//
//   node testes/conferir-prontidao.mjs <emagrecimento|hipertrofia> [pasta-do-repo]
//
// Monta estados à mão, com a data de hoje fixa, e confere o que
// js/treino/prontidao.js devolve. Os números são os do regras.js de cada
// plano, por isso o perfil é obrigatório: o mínimo da Adaptação é de 3
// semanas na hipertrofia e de 4 no emagrecimento.
//
// O critério de prática (cada exercício feito N vezes) saiu: a passagem de
// fase não depende mais de ter repetido cada exercício um número mínimo de
// vezes. Por isso os cenários do documento que eram só dela (6) viraram
// conferências de que ela não existe mais.
//
// Sai com código 1 se algum cenário falhar.

import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [perfil, pasta = '.'] = process.argv.slice(2);
if (perfil !== 'emagrecimento' && perfil !== 'hipertrofia') {
  console.error('Uso: node testes/conferir-prontidao.mjs <emagrecimento|hipertrofia> [pasta-do-repo]');
  process.exit(1);
}

// js/perfil.js lê o perfil do localStorage quando carrega. No Node não existe
// localStorage, então montamos um de mentira antes dos imports.
const guardado = new Map([['central-de-treino-perfil', perfil]]);
globalThis.localStorage = {
  getItem: (chave) => guardado.get(chave) ?? null,
  setItem: (chave, valor) => guardado.set(chave, String(valor)),
  removeItem: (chave) => guardado.delete(chave),
};

const modulo = (caminho) => import(pathToFileURL(resolve(pasta, caminho)).href);

const { prontidao } = await modulo('js/treino/prontidao.js');
const { sugerirProximoCiclo } = await modulo('js/treino/regras-do-ciclo.js');
const { montarTreinos } = await modulo('js/treino/gerador.js');
const { buscarExercicio } = await modulo('js/dados/exercicios.js');
const { regras } = await modulo('js/planos/index.js');
const { migrarEstado } = await modulo('js/estado.js');
const { somarDias } = await modulo('js/util/datas.js');

const HOJE = '2026-11-30';
const OPCOES = regras.prontidao;
const MINIMO_DA_ADAPTACAO = OPCOES.semanasMinimas.adaptacao;
const MINIMO_DA_CONSTRUCAO = OPCOES.semanasMinimas.construcao;

let falhas = 0;
let cenarios = 0;

function conferir(titulo, obtido, esperado) {
  cenarios += 1;
  if (obtido === esperado) return;
  falhas += 1;
  console.log(`  FALHA ${titulo}\n    esperado: ${esperado}\n    obtido:   ${obtido}`);
}

const criterio = (fase, id) => fase.criterios.find((item) => item.id === id) ?? null;
const faltando = (fase) => fase.criterios.filter((item) => !item.ok).map((item) => item.id).join(', ') || '—';

// --- Montagem de estados -------------------------------------------------------

// Monta um ciclo com treinos de verdade (o gerador do plano ativo) e as
// sessões de "semanas" semanas seguidas, a partir de inicioDaFase.
//
//   reps: 'topo' | 'minimo' | 'abaixo'   repetições de cada série
//   carga: número ou (semana) => número  carga de cada série
//   feitosPorSemana: quantos treinos da semana acontecem (padrão: todos)
//   trocarNaPrimeira: faz o 1º treino com a alternativa de cada exercício
//   usarAntigo: id → id, para gravar o exercício que saiu (contaComo)
//   dor: [{ dia, exercicioId }]  dias (desde inicioDaFase) com dor marcada
function montarCiclo({
  fase = 'adaptacao',
  dias = 3,
  inicioDaFase: inicio,
  semanas = 1,
  reps = 'topo',
  carga = () => 20,
  feitosPorSemana = dias,
  trocarNaPrimeira = false,
  usarAntigo = {},
  dor = [],
  retorno = false,
  comInicioDaFase = true,
  id = 'ciclo_1',
} = {}) {
  const treinos = montarTreinos({ diasPorSemana: dias, fase });
  const porDia = new Map(dor.map((item) => [item.dia, item.exercicioId]));
  const sessoes = [];
  let ordem = 0;

  for (let semana = 0; semana < semanas; semana += 1) {
    for (let d = 0; d < feitosPorSemana; d += 1) {
      const treino = treinos[ordem % treinos.length];
      // Com até 3 treinos na semana eles ficam dia sim, dia não, como na vida
      // real: assim existe treino em quase todos os "há N dias" dos cenários.
      const diaDaFase = semana * 7 + (dias <= 3 ? d * 2 : d);
      const data = somarDias(inicio, diaDaFase);
      const comDor = porDia.get(diaDaFase) ?? null;
      sessoes.push({
        id: `sessao_${ordem}`,
        treinoId: treino.id,
        data,
        proximoAntes: ordem % treinos.length,
        series: treino.exercicios.map((item) => {
          const original = item.exercicioId;
          const trocado = trocarNaPrimeira && ordem === 0 ? buscarExercicio(original)?.alternativa ?? original : original;
          const exercicioId = usarAntigo[trocado] ?? trocado;
          const valor = typeof carga === 'function' ? carga(semana) : carga;
          return {
            exercicioId,
            alvo: item.alvo,
            ...(comDor === exercicioId ? { joelho: true } : {}),
            series: Array.from({ length: item.series }, () => ({
              carga: valor,
              reps: reps === 'topo' ? item.alvo.max : reps === 'minimo' ? item.alvo.min : item.alvo.min - 2,
            })),
          };
        }),
      });
      ordem += 1;
    }
  }

  const ciclo = {
    id,
    status: 'ativo',
    inicio,
    fim: null,
    diasPorSemana: dias,
    fase,
    local: 'academia',
    treinos,
    proximo: ordem % treinos.length,
    sessoes,
    extras: [],
  };
  if (comInicioDaFase) ciclo.inicioDaFase = inicio;
  if (retorno) ciclo.retorno = true;
  return ciclo;
}

function estadoCom(...ciclos) {
  return {
    versao: 6,
    revisao: 1,
    cicloAtivoId: ciclos.at(-1).id,
    ciclos,
    progressao: {},
    progressaoCardio: {},
    habitos: [],
    habitoTreinos: { meta: { vezes: 3, periodo: 'semana' } },
    configuracoes: {},
    sessaoEmAndamento: null,
  };
}

// inicioDaFase para que "semanas" semanas inteiras já tenham passado hoje.
const inicioDe = (semanas, diasAMenos = 0) => somarDias(HOJE, -(semanas * 7 - diasAMenos));

// --- Os cenários do documento --------------------------------------------------

console.log(`\nprontidão · ${perfil} · hoje ${HOJE}`);

// 1. Adaptação com 1 dia por semana, 1 treino feito, 8 dias depois.
{
  const fase = prontidao(estadoCom(montarCiclo({ dias: 1, inicioDaFase: somarDias(HOJE, -8), semanas: 2, feitosPorSemana: 1, reps: 'topo' })), HOJE);
  // 2 treinos em 2 semanas, mas o mínimo de tempo da fase não fechou.
  conferir('1. 8 dias na Adaptação não está pronto', fase.pronto, false);
  conferir('1. o tempo não fechou', criterio(fase, 'tempo').ok, false);
  conferir('1. são 4 critérios, sem o da prática', fase.total, 4);
  conferir('1. não existe critério de prática', criterio(fase, 'pratica'), null);
}

// 2 e 3. Tempo mínimo da Adaptação, que muda de plano para plano.
{
  const cheio = (semanas, extras = {}) => montarCiclo({ dias: 3, inicioDaFase: inicioDe(semanas), semanas, reps: 'topo', ...extras });
  const pronto = prontidao(estadoCom(cheio(MINIMO_DA_ADAPTACAO)), HOJE);
  conferir(`2. ${MINIMO_DA_ADAPTACAO} semanas completas: pronto (faltando: ${faltando(pronto)})`, pronto.pronto, true);
  conferir('2. a próxima é a Construção', pronto.proxima, 'construcao');

  const quaseNoTempo = prontidao(estadoCom(montarCiclo({ dias: 3, inicioDaFase: inicioDe(MINIMO_DA_ADAPTACAO, 1), semanas: MINIMO_DA_ADAPTACAO, reps: 'topo' })), HOJE);
  conferir('2. faltando 1 dia para o mínimo: não está pronto', quaseNoTempo.pronto, false);
  conferir('2. o que falta é o tempo', faltando(quaseNoTempo), 'tempo');

  const umaSemanaAMenos = prontidao(estadoCom(cheio(MINIMO_DA_ADAPTACAO - 1)), HOJE);
  conferir(`3. ${MINIMO_DA_ADAPTACAO - 1} semanas: não está pronto neste plano`, umaSemanaAMenos.pronto, false);
  conferir('3. o tempo é um dos que faltam', criterio(umaSemanaAMenos, 'tempo').ok, false);
}

// 4. Dor articular dentro e fora da janela.
{
  const semanas = MINIMO_DA_ADAPTACAO;
  const treinos = montarTreinos({ diasPorSemana: 3, fase: 'adaptacao' });
  const alvo = treinos[0].exercicios[0].exercicioId;
  const comDor = (diasAtras) => {
    const inicio = inicioDe(semanas);
    const dia = semanas * 7 - diasAtras;
    const estado = estadoCom(montarCiclo({ dias: 3, inicioDaFase: inicio, semanas, reps: 'topo', dor: [{ dia, exercicioId: alvo }] }));
    const marcou = estado.ciclos[0].sessoes.some((sessao) => sessao.series.some((item) => item.joelho));
    conferir(`4. existe treino há ${diasAtras} dias para marcar a dor`, marcou, true);
    return prontidao(estado, HOJE);
  };
  const recente = comDor(10);
  conferir('4. dor há 10 dias: não está pronto', recente.pronto, false);
  conferir('4. o que falta é a dor', criterio(recente, 'dor').ok, false);
  const naBorda = comDor(OPCOES.janelaDaDor);
  conferir(`4. dor há ${OPCOES.janelaDaDor} dias: ainda dentro da janela`, criterio(naBorda, 'dor').ok, false);
  const antiga = comDor(17);
  conferir('4. dor há 17 dias: a dor já liberou', criterio(antiga, 'dor').ok, true);
  conferir('4. dor fora da janela: pronto', antiga.pronto, true);
}

// 5. Mudança de 3 para 4 dias no meio da fase: a fase continua a mesma.
{
  const inicio = inicioDe(MINIMO_DA_ADAPTACAO + 1);
  const deTres = montarCiclo({ dias: 3, inicioDaFase: inicio, semanas: 2, reps: 'topo', id: 'ciclo_1' });
  deTres.status = 'encerrado';
  deTres.fim = somarDias(inicio, 13);
  const deQuatro = montarCiclo({ dias: 4, inicioDaFase: inicio, semanas: MINIMO_DA_ADAPTACAO - 1, reps: 'topo', id: 'ciclo_2' });
  deQuatro.inicio = somarDias(inicio, 14);
  deQuatro.sessoes = deQuatro.sessoes.map((sessao, i) => ({ ...sessao, id: `sessao_b${i}`, data: somarDias(sessao.data, 14) }));
  const fase = prontidao(estadoCom(deTres, deQuatro), HOJE);
  conferir('5. a fase continua desde o primeiro ciclo', fase.inicioDaFase, inicio);
  conferir('5. o tempo da fase já fechou', criterio(fase, 'tempo').ok, true);
}

// 6. A prática saiu dos critérios: um exercício feito poucas vezes não barra
// mais a passagem. Com 1 dia por semana, cada exercício é feito 1 vez por
// semana — antes isso travava a fase, agora o que decide é tempo, cargas, dor
// e constância.
{
  const semanas = MINIMO_DA_ADAPTACAO;
  const poucasVezes = prontidao(estadoCom(montarCiclo({ dias: 1, inicioDaFase: inicioDe(semanas), semanas, reps: 'topo' })), HOJE);
  conferir(`6. ${semanas} semanas de 1 dia: pronto, sem exigência de prática (faltando: ${faltando(poucasVezes)})`, poucasVezes.pronto, true);
  conferir('6. nenhum critério fala em prática', poucasVezes.criterios.some((item) => item.id === 'pratica'), false);
  conferir('6. os critérios são tempo, cargas, dor e constância',
    poucasVezes.criterios.map((item) => item.id).join(', '), 'tempo, cargas, dor, constancia');
}

// 7. Exercício que saiu (contaComo) não conta nas cargas do novo.
//
// O cenário é o da troca de exercícios: a fase inteira foi treinada com os
// exercícios antigos, e os novos acabaram de entrar no ciclo. As cargas não
// vêm junto, porque são de outro aparelho.
{
  const semanas = MINIMO_DA_ADAPTACAO;
  const { EXERCICIOS } = await modulo('js/dados/exercicios.js');
  const antecessor = new Map();
  for (const item of EXERCICIOS) if (item.contaComo) antecessor.set(item.contaComo, item.id);
  const usarAntigo = Object.fromEntries(antecessor);
  conferir('7. há exercícios com contaComo para trocar', antecessor.size > 0, true);
  const comum = { dias: 3, inicioDaFase: inicioDe(semanas), semanas, reps: 'topo' };
  const comOsNovos = prontidao(estadoCom(montarCiclo(comum)), HOJE);
  const comOsAntigos = prontidao(estadoCom(montarCiclo({ ...comum, usarAntigo })), HOJE);
  // "12 de 20 exercícios firmes, precisa de 16" → 12
  const firmes = (fase) => Number(criterio(fase, 'cargas').texto.match(/^(\d+)/)?.[1] ?? -1);
  conferir('7. com os exercícios novos as cargas fecham', criterio(comOsNovos, 'cargas').ok, true);
  conferir(`7. mas não contam como carga: ${firmes(comOsAntigos)} firmes contra ${firmes(comOsNovos)}`, firmes(comOsAntigos) < firmes(comOsNovos), true);
}

// 8. Construção: força subindo, e carga baixada barrando a passagem.
{
  const semanas = MINIMO_DA_CONSTRUCAO;
  const inicio = inicioDe(semanas);
  const subindo = prontidao(estadoCom(montarCiclo({ fase: 'construcao', dias: 3, inicioDaFase: inicio, semanas, reps: 'topo', carga: (semana) => 20 + semana * 2.5 })), HOJE);
  conferir(`8. força subindo em tudo: pronto (faltando: ${faltando(subindo)})`, subindo.pronto, true);

  const parado = prontidao(estadoCom(montarCiclo({ fase: 'construcao', dias: 3, inicioDaFase: inicio, semanas, reps: 'topo', carga: () => 20 })), HOJE);
  conferir('8. carga e repetições iguais do começo ao fim: não está pronto', parado.pronto, false);
  conferir('8. o que falta são as cargas', criterio(parado, 'cargas').ok, false);

  const baixando = prontidao(estadoCom(montarCiclo({ fase: 'construcao', dias: 3, inicioDaFase: inicio, semanas, reps: 'abaixo', carga: (semana) => 20 + semana * 2.5 })), HOJE);
  conferir('8. carga baixada nas últimas 2 semanas: não está pronto', baixando.pronto, false);
  conferir('8. o que falta são as cargas', criterio(baixando, 'cargas').ok, false);
}

// 9. Consolidação: a semana leve entra por cansaço ou pelo teto.
{
  const leveCom = (semanas, reps) => prontidao(estadoCom(montarCiclo({ fase: 'consolidacao', dias: 3, inicioDaFase: inicioDe(semanas), semanas, reps })), HOJE).semanaLeve;
  const { aPartirDe, semprePor } = OPCOES.semanaLeve;
  conferir(`9. ${aPartirDe - 1} semanas com cargas baixando: ainda não é hora`, leveCom(aPartirDe - 1, 'abaixo').hora, false);
  conferir(`9. ${aPartirDe} semanas com cargas baixando: hora da semana leve`, leveCom(aPartirDe, 'abaixo').hora, true);
  conferir(`9. ${semprePor} semanas sem cansaço: hora da semana leve`, leveCom(semprePor, 'topo').hora, true);
  conferir(`9. ${semprePor - 1} semanas sem cansaço: ainda não é hora`, leveCom(semprePor - 1, 'topo').hora, false);
}

// 10. Semana leve: 7 dias e volta para a Construção.
{
  const curta = prontidao(estadoCom(montarCiclo({ fase: 'leve', dias: 3, inicioDaFase: somarDias(HOJE, -5), semanas: 1, reps: 'topo' })), HOJE);
  conferir('10. semana leve com 5 dias: ainda não terminou', curta.pronto, false);
  const cheia = prontidao(estadoCom(montarCiclo({ fase: 'leve', dias: 3, inicioDaFase: somarDias(HOJE, -7), semanas: 1, reps: 'topo' })), HOJE);
  conferir('10. semana leve com 7 dias: terminou', cheia.pronto, true);
  conferir('10. a próxima é a Construção', cheia.proxima, 'construcao');
  conferir('10. a sugestão é a Construção', sugerirProximoCiclo(estadoCom(montarCiclo({ fase: 'leve', dias: 3, inicioDaFase: somarDias(HOJE, -7), semanas: 1, reps: 'topo' })), HOJE).fase, 'construcao');
}

// 11. Pausa longa: volta pela Adaptação, como retorno.
{
  const pausa = OPCOES.pausaQueLevaAoRetorno + 1;
  const parado = montarCiclo({ fase: 'construcao', dias: 3, inicioDaFase: somarDias(HOJE, -(pausa + 14)), semanas: 2, reps: 'topo' });
  const estado = estadoCom(parado);
  const sugestao = sugerirProximoCiclo(estado, HOJE);
  conferir(`11. ${pausa} dias sem treinar: a sugestão é a Adaptação`, sugestao.fase, 'adaptacao');
  conferir('11. marcada como retorno', sugestao.retorno, true);

  const minimo = OPCOES.retorno.semanasMinimas;
  const voltando = prontidao(estadoCom(montarCiclo({ dias: 3, inicioDaFase: inicioDe(minimo), semanas: minimo, reps: 'topo', retorno: true })), HOJE);
  conferir(`11. retorno com ${minimo} semanas: pronto (faltando: ${faltando(voltando)})`, voltando.pronto, true);
  conferir('11. o retorno também não tem critério de prática', criterio(voltando, 'pratica'), null);
  conferir('11. o mínimo do retorno é menor', voltando.semanasMinimas, minimo);
}

// 12. Ciclos antigos, sem inicioDaFase: depois da migração, o mesmo resultado.
{
  const semanas = MINIMO_DA_ADAPTACAO;
  const inicio = inicioDe(semanas);
  const comCampo = estadoCom(montarCiclo({ dias: 3, inicioDaFase: inicio, semanas, reps: 'topo' }));
  const antigo = estadoCom(montarCiclo({ dias: 3, inicioDaFase: inicio, semanas, reps: 'topo', comInicioDaFase: false }));
  antigo.versao = 5;
  antigo.ciclos = antigo.ciclos.map((ciclo) => ({ ...ciclo, semanas: 4 }));
  const migrado = migrarEstado(antigo);
  conferir('12. a migração aceita o estado antigo', Boolean(migrado), true);
  conferir('12. o ciclo ganha inicioDaFase', migrado.ciclos[0].inicioDaFase, inicio);
  conferir('12. a prontidão dá o mesmo resultado', prontidao(migrado, HOJE).pronto, prontidao(comCampo, HOJE).pronto);
  conferir('12. e o mesmo início de fase', prontidao(migrado, HOJE).inicioDaFase, prontidao(comCampo, HOJE).inicioDaFase);
}

// Parte B, teste 7: o ciclo ativo de um estado antigo passa a ter os
// exercícios novos, e o histórico e as cargas antigas continuam lá.
{
  const inicio = inicioDe(2);
  const antigo = estadoCom(montarCiclo({ dias: 3, inicioDaFase: inicio, semanas: 2, reps: 'topo', comInicioDaFase: false }));
  antigo.versao = 5;
  antigo.progressao = { 'supino-halteres': { carga: 22, decisao: 'manter', abaixoSeguidas: 0, ultima: null, recorde: null } };
  // Um ciclo salvo antes da troca ainda traz um exercício que saiu.
  antigo.ciclos[0].treinos[0].exercicios[0] = { exercicioId: 'supino-halteres', series: 3, alvo: { min: 8, max: 12, medida: 'reps' } };
  const migrado = migrarEstado(antigo);
  const idsDoCiclo = migrado.ciclos[0].treinos.flatMap((treino) => treino.exercicios.map((item) => item.exercicioId));
  conferir('B7. o ciclo ativo não usa mais o exercício que saiu', idsDoCiclo.includes('supino-halteres'), false);
  conferir('B7. todos os exercícios do ciclo estão liberados', idsDoCiclo.every((id) => buscarExercicio(id)?.status === 'liberado'), true);
  conferir('B7. a carga antiga continua salva', migrado.progressao['supino-halteres'].carga, 22);
  conferir('B7. o histórico continua salvo', migrado.ciclos[0].sessoes.length, antigo.ciclos[0].sessoes.length);
}

console.log(falhas === 0
  ? `\nProntidão: ${cenarios} conferências, tudo certo.`
  : `\nProntidão: ${falhas} de ${cenarios} conferências falharam.`);
process.exit(falhas === 0 ? 0 : 1);
