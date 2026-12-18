import { buscarExercicio } from '../dados/exercicios.js';

// Séries de aquecimento (seção "Aquecimento" do plano de hipertrofia; o resumo
// da regra está no CLAUDE.md). Valem só nos planos com aquecimentoEmSeries.
//
// São séries **extras**: vêm antes das séries válidas do mesmo exercício e não
// substituem nenhuma delas. As válidas continuam com 100% da carga de
// trabalho. Não contam para volume, constância nem progressão, e não alteram a
// carga registrada do exercício — por isso ficam em `item.aquecimento`, fora de
// `item.series`, que é o que a progressão lê.
//
// Quem aquece: o primeiro exercício de cada região (inferior, superior e core)
// do treino do dia, seja ele composto ou isolado. Não é um exercício fixo: como
// os treinos giram, a fase troca alguns na Construção e a ordem pode mudar no
// meio do treino, o exercício aquecido muda junto. Quem decide isso na sessão é
// ajustarAquecimento, em js/treino/sessao.js.

// Séries por fase: 1 a ~50% na Readaptação e na semana de alívio; 2 (~50% e
// ~80%) na Construção e na Hipertrofia.
const POR_FASE = {
  adaptacao: [{ percentual: 50, reps: 8 }],
  construcao: [{ percentual: 50, reps: 8 }, { percentual: 80, reps: 5 }],
  consolidacao: [{ percentual: 50, reps: 8 }, { percentual: 80, reps: 5 }],
  leve: [{ percentual: 50, reps: 8 }],
};

// Sem carga para calcular (peso do corpo, barra assistida ou primeira vez no
// exercício): 1 série fácil. Nos exercícios medidos em segundos, como a
// prancha, a série fácil também é em segundos — metade do tempo das válidas.
export const DOSE_SEM_CARGA = {
  reps: { min: 5, max: 6 },
  segundos: { min: 15, max: 20 },
};

export function doseSemCarga(exercicio) {
  return exercicio?.medida === 'segundos' ? DOSE_SEM_CARGA.segundos : DOSE_SEM_CARGA.reps;
}

// Entre as séries de aquecimento, cerca de 1 min. Da última até a 1ª válida
// vale a pausa normal das Configurações.
export const PAUSA_DO_AQUECIMENTO = 60;

// O exercício tem carga de trabalho registrada para calcular o percentual.
export function temCargaDeTrabalho(exercicio, carga) {
  return Boolean(exercicio) && exercicio.incremento > 0 && Number.isFinite(carga) && carga > 0;
}

export function quantasDeAquecimento(fase, comCarga = true) {
  return comCarga ? (POR_FASE[fase] ?? POR_FASE.construcao).length : 1;
}

// As regiões que ganham um aquecimento cada, uma vez por treino. O exercício
// que abre a região aquece; os seguintes não, porque ela já está aquecida.
export const REGIOES_QUE_AQUECEM = ['inferiores', 'superiores', 'core'];

// A região de aquecimento de um exercício, ou null quando ele não entra na
// conta. O tipo não importa: isolado que abre a região aquece igual.
export function regiaoDoAquecimento(exercicio) {
  return REGIOES_QUE_AQUECEM.includes(exercicio?.regiao) ? exercicio.regiao : null;
}

// Índices dos exercícios que recebem aquecimento, na ordem dada: o 1º de cada
// região. Serve para a prévia do treino montado; na sessão, quem decide é o
// ajustarAquecimento, que leva em conta a ordem do dia e o que já foi feito.
export function indicesComAquecimento(exercicioIds) {
  const regioes = new Set(REGIOES_QUE_AQUECEM);
  const indices = [];
  exercicioIds.forEach((id, i) => {
    const regiao = regiaoDoAquecimento(buscarExercicio(id));
    if (!regiao || !regioes.has(regiao)) return;
    regioes.delete(regiao);
    indices.push(i);
  });
  return indices;
}

// Carga da série: percentual × carga de trabalho, arredondada para baixo no
// degrau do aparelho. Se ficar abaixo do menor peso, usa o menor.
export function cargaDeAquecimento(carga, percentual, incremento) {
  const degrau = incremento > 0 ? incremento : 1;
  const descida = Math.floor(((carga * percentual) / 100) / degrau) * degrau;
  return Math.round(Math.max(degrau, descida) * 100) / 100;
}

// As séries de aquecimento de um exercício na fase do ciclo.
export function seriesDeAquecimento({ exercicio, carga, fase }) {
  if (!exercicio) return [];
  if (!temCargaDeTrabalho(exercicio, carga)) {
    return [{ carga: null, reps: doseSemCarga(exercicio).min, feita: false, percentual: null }];
  }
  return (POR_FASE[fase] ?? POR_FASE.construcao).map(({ percentual, reps }) => ({
    carga: cargaDeAquecimento(carga, percentual, exercicio.incremento),
    reps,
    feita: false,
    percentual,
  }));
}
