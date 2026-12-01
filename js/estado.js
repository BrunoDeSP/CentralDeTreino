import { armazenamento } from './armazenamento/index.js';
import { CONFIGURACOES_PADRAO } from './config.js';
import { montarTreinos, montarExtra } from './treino/gerador.js';
import { GRUPOS_A_MAIS } from './dados/modelos.js';
import { hojeISO } from './util/datas.js';

// Estado completo do app. Formato salvo (versão 6):
// {
//   versao: 6,
//   revisao: 0,   // sobe a cada alteração; a cópia na planilha compara por ele
//   cicloAtivoId: 'ciclo_...' | null,
//   ciclos: [ { id, status, inicio, fim, diasPorSemana, fase, inicioDaFase, retorno?, local, treinos, proximo, sessoes, extras } ],
//            (extras = dias a mais adicionados na semana; sessões deles têm extra: true)
//            (inicioDaFase: a fase pode atravessar ciclos, por isso tem o
//             próprio início; retorno marca a volta depois de uma pausa longa)
//   progressao: { [exercicioId]: { carga, decisao, abaixoSeguidas, ultima, recorde } },
//   progressaoCardio: { fim|core|longo: { sugerido, subiuEm }, intervalado: { tiros } },
//   habitos: [ { id, nome, cor, meta: { vezes, periodo }, dias, criadoEm } ],
//   habitoTreinos: { meta: { vezes, periodo } },   // os dias vêm dos treinos concluídos
//   configuracoes: { pausaSegundos, pausaAutomatica, alertaFimDaPausa, telaLigada, checkupFeito },
//   sessaoEmAndamento: null | { cicloId, treinoId, data, iniciadaEm, circuito, itens, pausa }
// }

const VERSAO = 6;
const META_PADRAO_DOS_TREINOS = { vezes: 3, periodo: 'semana' };
let estado = null;
const ouvintes = []; // avisados depois de cada alteração salva (ex.: cópia na planilha)

export function estadoVazio() {
  return {
    versao: VERSAO,
    revisao: 0,
    cicloAtivoId: null,
    ciclos: [],
    progressao: {},
    progressaoCardio: {},
    habitos: [],
    habitoTreinos: { meta: { ...META_PADRAO_DOS_TREINOS } },
    configuracoes: { ...CONFIGURACOES_PADRAO },
    sessaoEmAndamento: null,
  };
}

export async function carregarEstado() {
  const salvo = await armazenamento.carregar();
  estado = migrar(salvo) ?? estadoVazio();
  return estado;
}

export function lerEstado() {
  return estado;
}

// Aplica uma alteração e salva. Devolve o que a alteração devolver.
export async function alterarEstado(alteracao) {
  const resultado = alteracao(estado);
  estado.revisao = (estado.revisao ?? 0) + 1;
  const salvou = await armazenamento.salvar(estado);
  if (!salvou) throw new Error('Falha ao salvar.');
  for (const ouvinte of ouvintes) {
    try {
      ouvinte(estado);
    } catch (erro) {
      console.error(erro); // o que foi salvo continua salvo
    }
  }
  return resultado;
}

export function aoSalvar(ouvinte) {
  ouvintes.push(ouvinte);
}

// Troca todos os dados deste celular pelos que vieram da planilha.
// Converte versões antigas; devolve false se os dados não forem do app.
export async function substituirEstado(dados) {
  const novo = migrar(dados);
  if (!novo) return false;
  const salvou = await armazenamento.salvar(novo);
  if (!salvou) return false;
  estado = novo;
  return true;
}

// Existe algo que valha guardar? (Um app recém-instalado não tem.)
export function temDados(alvo = estado) {
  return Boolean(alvo && (alvo.ciclos?.length || alvo.habitos?.length || Object.keys(alvo.progressao ?? {}).length));
}

export async function apagarTudo() {
  await armazenamento.apagar();
  estado = estadoVazio();
}

// Converte dados salvos por versões antigas do app, sem perder nada.
// Exportado com nome próprio para os testes da migração (ver testes/).
export { migrar as migrarEstado };

function migrar(salvo) {
  if (!salvo || typeof salvo !== 'object' || !Array.isArray(salvo.ciclos)) return null;
  const migrado = { ...salvo };

  // 1 → 2: progressão de carga, configurações e treino em andamento.
  if (migrado.versao === 1) migrado.versao = 2;
  // 2 → 3: hábitos.
  if (migrado.versao === 2) migrado.versao = 3;
  // 3 → 4: meta própria do hábito Treinos.
  if (migrado.versao === 3) migrado.versao = 4;
  // 4 → 5: plano oficial com fases. O ciclo de teste (sem fase) é encerrado;
  // o histórico e as cargas continuam salvos.
  if (migrado.versao === 4) {
    migrado.ciclos = migrado.ciclos.map((ciclo) =>
      ciclo.status === 'ativo' && !ciclo.fase ? { ...ciclo, status: 'encerrado', fim: hojeISO() } : ciclo,
    );
    if (!migrado.ciclos.some((ciclo) => ciclo.id === migrado.cicloAtivoId && ciclo.status === 'ativo')) migrado.cicloAtivoId = null;
    migrado.versao = 5;
  }
  // 5 → 6: a fase acaba por prontidão, e não por um número de semanas
  // escolhido; e os treinos passam a ser só de máquina, smith e polia.
  // O campo "semanas" fica onde está, mas não decide mais nada.
  if (migrado.versao === 5) {
    migrado.ciclos = comInicioDaFase(migrado.ciclos);
    migrado.ciclos = migrado.ciclos.map((ciclo) =>
      ciclo.id === migrado.cicloAtivoId ? comExerciciosDeHoje(ciclo) : ciclo,
    );
    migrado.versao = 6;
  }
  if (migrado.versao !== VERSAO) return null;

  // Dias a mais na semana: ciclos salvos antes disso começam sem nenhum.
  migrado.ciclos = migrado.ciclos.map((ciclo) => (Array.isArray(ciclo.extras) ? ciclo : { ...ciclo, extras: [] }));
  migrado.revisao = Number.isFinite(migrado.revisao) ? migrado.revisao : 0;
  migrado.progressao ??= {};
  migrado.progressaoCardio ??= {};
  migrado.habitos ??= [];
  migrado.habitoTreinos ??= { meta: { ...META_PADRAO_DOS_TREINOS } };
  migrado.configuracoes = { ...CONFIGURACOES_PADRAO, ...migrado.configuracoes };
  migrado.sessaoEmAndamento ??= null;
  return migrado;
}

// Início da fase dos ciclos salvos antes do campo: o começo do primeiro ciclo
// da sequência de ciclos seguidos com a mesma fase, em ordem de início. Uma
// fase que atravessou uma troca de dias por semana continua contando do começo.
function comInicioDaFase(ciclos) {
  const emOrdem = [...ciclos].sort((a, b) => a.inicio.localeCompare(b.inicio));
  const inicios = new Map();
  let faseAnterior = null;
  let inicioDaSequencia = null;
  for (const ciclo of emOrdem) {
    if (ciclo.fase !== faseAnterior) {
      faseAnterior = ciclo.fase;
      inicioDaSequencia = ciclo.inicio;
    }
    inicios.set(ciclo.id, inicioDaSequencia);
  }
  return ciclos.map((ciclo) =>
    ciclo.inicioDaFase ? ciclo : { ...ciclo, inicioDaFase: inicios.get(ciclo.id) ?? ciclo.inicio });
}

// Os treinos do ciclo são montados quando o ciclo é criado. Sem isto, a troca
// para máquinas, smith e polia só apareceria no próximo ciclo. Os ids e as
// letras não mudam, porque a sequência é a mesma; "proximo", "sessoes" e
// "extras" ficam como estão. Um dia a mais já feito não é remontado: o que
// ele registrou está na sessão. Um treino em andamento termina como começou.
function comExerciciosDeHoje(ciclo) {
  if (!ciclo.fase || !ciclo.diasPorSemana) return ciclo;
  const feitos = new Set((ciclo.sessoes ?? []).map((sessao) => sessao.treinoId));
  return {
    ...ciclo,
    treinos: montarTreinos({ diasPorSemana: ciclo.diasPorSemana, fase: ciclo.fase }),
    extras: (ciclo.extras ?? []).map((treino) => (feitos.has(treino.id) ? treino : remontarExtra(ciclo, treino) ?? treino)),
  };
}

function remontarExtra(ciclo, treino) {
  const { semana, posicao, grupo, origem } = treino.extra ?? {};
  if (!Number.isFinite(posicao)) return null;
  const chaves = grupo ? GRUPOS_A_MAIS[grupo]?.chaves ?? [] : [];
  return montarExtra({
    id: treino.id,
    diasPorSemana: ciclo.diasPorSemana,
    fase: ciclo.fase,
    posicao,
    semana,
    vezesDoGrupo: Math.max(0, chaves.indexOf(origem)),
    intervaladoLivre: Boolean(treino.cardio?.intervalado),
  });
}
