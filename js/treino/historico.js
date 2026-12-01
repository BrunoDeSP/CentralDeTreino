import { EXERCICIOS, buscarExercicio } from '../dados/exercicios.js';
import { REGIOES, TIPOS_DE_CARDIO, regiaoDoExercicio, buscarCardio } from '../dados/regioes.js';
import { doseSugerida } from './gerador.js';
import { usaCarga } from './progressao.js';
import { kg, numero } from '../util/texto.js';

// Histórico de exercícios, montado a partir dos treinos concluídos de todos
// os ciclos. Por isso vale para qualquer treino e ciclo.

function sessoesEmOrdem(estado) {
  return estado.ciclos
    .flatMap((ciclo) => ciclo.sessoes)
    .filter((sessao) => sessao.series || sessao.cardio)
    .sort((a, b) => a.data.localeCompare(b.data));
}

// exercicioId -> [{ data, series: [{ carga, reps }], alvo }], do mais antigo ao mais recente.
export function historicoDeForca(estado) {
  const porExercicio = new Map();
  for (const sessao of sessoesEmOrdem(estado)) {
    for (const item of sessao.series ?? []) {
      if (!item.series?.length) continue;
      const lista = porExercicio.get(item.exercicioId) ?? [];
      lista.push({ data: sessao.data, series: item.series, alvo: item.alvo });
      porExercicio.set(item.exercicioId, lista);
    }
  }
  return porExercicio;
}

// tipo de cardio -> [{ data, minutos }]
export function historicoDeCardio(estado) {
  const porTipo = new Map();
  for (const sessao of sessoesEmOrdem(estado)) {
    if (!sessao.cardio) continue;
    const lista = porTipo.get(sessao.cardio.tipo) ?? [];
    lista.push({ data: sessao.data, minutos: sessao.cardio.minutos, nivel: sessao.cardio.nivel ?? null });
    porTipo.set(sessao.cardio.tipo, lista);
  }
  return porTipo;
}

// Tudo o que a página do exercício mostra: carga atual, melhor marca,
// quantas vezes fez com cada carga e a evolução treino a treino.
export function resumoDeForca(exercicioId, registros, progressao = null) {
  const exercicio = buscarExercicio(exercicioId);
  const comCarga = usaCarga(exercicio);
  const medida = registros.at(-1)?.alvo?.medida ?? 'reps';
  const cargas = new Map();
  const evolucao = [];
  let recorde = null;

  for (const { data, series } of registros) {
    const nestaVez = new Set();
    for (const serie of series) {
      const carga = comCarga && Number.isFinite(serie.carga) ? serie.carga : null;
      const entrada = cargas.get(carga) ?? { carga, vezes: 0, series: 0 };
      entrada.series += 1;
      if (!nestaVez.has(carga)) {
        entrada.vezes += 1;
        nestaVez.add(carga);
      }
      cargas.set(carga, entrada);
      const marca = { carga, reps: serie.reps, data };
      if (!recorde || superou(marca, recorde, comCarga)) recorde = marca;
    }
    const comValor = series.filter((serie) => Number.isFinite(serie.carga));
    if (comCarga && comValor.length) evolucao.push({ data, valor: Math.max(...comValor.map((serie) => serie.carga)) });
    if (!comCarga) evolucao.push({ data, valor: Math.max(...series.map((serie) => serie.reps)) });
  }

  const ultimaCarga = evolucao.at(-1)?.valor ?? null;
  return {
    exercicio,
    regiao: regiaoDoExercicio(exercicio),
    comCarga,
    medida,
    vezes: registros.length,
    ultima: registros.at(-1),
    cargaAtual: comCarga ? (Number.isFinite(progressao?.carga) ? progressao.carga : ultimaCarga) : null,
    recorde,
    cargas: [...cargas.values()].sort((a, b) => (b.carga ?? -1) - (a.carga ?? -1)),
    evolucao,
    historico: [...registros].reverse(),
  };
}

function superou(a, b, comCarga) {
  if (comCarga && a.carga !== b.carga) return (a.carga ?? -1) > (b.carga ?? -1);
  return a.reps > b.reps;
}

export function resumoDeCardio(tipoId, registros) {
  const duracoes = new Map();
  for (const { minutos } of registros) duracoes.set(minutos, (duracoes.get(minutos) ?? 0) + 1);
  return {
    tipo: buscarCardio(tipoId),
    vezes: registros.length,
    ultima: registros.at(-1),
    totalMinutos: registros.reduce((total, registro) => total + registro.minutos, 0),
    duracoes: [...duracoes].map(([minutos, vezes]) => ({ minutos, vezes })).sort((a, b) => b.minutos - a.minutos),
    evolucao: registros.map(({ data, minutos }) => ({ data, valor: minutos })),
    historico: [...registros].reverse(),
  };
}

// Lista da aba Exercícios: cada região com todos os exercícios do plano, em
// ordem alfabética, tenham sido feitos ou não.
//
// Entram os `liberado` (que vão para os treinos montados), os `alternativa`
// (que entram pela troca no dia) e qualquer um com histórico, mesmo os que já
// saíram do plano — a carga antiga não some da tela. O mesmo vale para os
// aparelhos de cardio liberados.
//
// Cada item traz `feito`: com histórico vem o `resumo` completo; sem
// histórico vem a dose que o plano sugere, para a tela mostrar o que esperar.
export function exerciciosPorRegiao(estado) {
  const grupos = new Map(REGIOES.map((regiao) => [regiao.id, []]));
  const feitos = new Set();

  for (const [id, registros] of historicoDeForca(estado)) {
    const resumo = resumoDeForca(id, registros, estado.progressao?.[id]);
    if (!resumo.exercicio || !grupos.has(resumo.regiao)) continue;
    feitos.add(id);
    grupos.get(resumo.regiao).push({
      id,
      nome: resumo.exercicio.nome,
      papel: papelNoPlano(resumo.exercicio),
      feito: true,
      valor: valorDeForca(resumo),
      dose: null,
      resumo,
    });
  }

  for (const exercicio of EXERCICIOS) {
    if (feitos.has(exercicio.id) || !DO_PLANO.has(exercicio.status)) continue;
    if (!grupos.has(exercicio.regiao)) continue;
    grupos.get(exercicio.regiao).push({
      id: exercicio.id,
      nome: exercicio.nome,
      papel: papelNoPlano(exercicio),
      feito: false,
      valor: null,
      dose: doseSugerida(exercicio.id),
      resumo: null,
    });
  }

  const cardioFeito = new Set();
  for (const [tipo, registros] of historicoDeCardio(estado)) {
    const resumo = resumoDeCardio(tipo, registros);
    if (!resumo.tipo) continue;
    cardioFeito.add(tipo);
    grupos.get('cardio').push({
      id: `cardio-${tipo}`,
      nome: resumo.tipo.nome,
      papel: 'liberado',
      feito: true,
      valor: `${resumo.ultima.minutos} min`,
      dose: null,
      resumo,
    });
  }
  for (const tipo of TIPOS_DE_CARDIO) {
    if (cardioFeito.has(tipo.id) || tipo.status !== 'liberado') continue;
    grupos.get('cardio').push({
      id: `cardio-${tipo.id}`,
      nome: tipo.nome,
      papel: 'liberado',
      feito: false,
      valor: null,
      dose: null,
      resumo: null,
    });
  }

  return REGIOES.map((regiao) => ({
    regiao,
    itens: grupos.get(regiao.id).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
  }));
}

// Exercícios que o plano pode colocar num treino: os dos treinos montados e
// as alternativas, que entram pela troca no dia.
const DO_PLANO = new Set(['liberado', 'alternativa']);

function papelNoPlano(exercicio) {
  return DO_PLANO.has(exercicio.status) ? exercicio.status : 'fora';
}

export function valorDeForca(resumo) {
  if (resumo.comCarga) return Number.isFinite(resumo.cargaAtual) ? kg(resumo.cargaAtual) : '— kg';
  return `${numero(resumo.recorde?.reps ?? 0)} ${resumo.medida === 'segundos' ? 's' : 'reps'}`;
}
