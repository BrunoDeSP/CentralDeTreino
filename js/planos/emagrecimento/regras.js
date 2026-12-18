import { html } from '../../ui/html.js';

// O que muda do plano de emagrecimento para o de hipertrofia. Tudo o que o
// motor faz diferente de um plano para o outro passa por aqui, em vez de virar
// um "if" no gerador. Os valores abaixo reproduzem o site de origem.

export const regras = {
  // Na Consolidação, quantos compostos do começo ganham 1 série.
  compostosQueGanhamSerie: 2,

  // Fases que aceitam o intervalado. No plano dela, todas menos a semana leve.
  fasesComTiros: ['adaptacao', 'construcao', 'consolidacao'],

  // O dia a mais de cardio longo pode levar os tiros da semana.
  tirosNoCardioLongo: false,

  // Faixa curta na 3ª fase: o plano dela não tem. Os compostos ficam com 8–12
  // em todas as fases (nenhuma opção de dias marca faixaCurtaNaHipertrofia).
  principaisDeFaixaCurta: [],
  faixaCurta: null,

  // Prontidão: quando a fase acaba (js/treino/prontidao.js). A fase não tem
  // duração escolhida; estes são os números do plano. O mínimo da Adaptação é
  // de 4 semanas, uma a mais que no plano de hipertrofia, por causa do joelho.
  prontidao: {
    // Tempo mínimo em cada fase, em semanas.
    semanasMinimas: { adaptacao: 4, construcao: 4 },
    // Quantas vezes cada exercício da fase precisa ter sido feito.
    praticaMinima: 3,
    // Adaptação: fração dos exercícios sem nenhuma série abaixo da faixa nas
    // 2 últimas vezes.
    cargasFirmes: 0.8,
    // Construção: fração dos exercícios com força estimada maior que no
    // começo da fase.
    forcaSubindo: 2 / 3,
    // Semana leve: entra por cansaço depois de "aPartirDe" semanas de
    // Consolidação, e de qualquer jeito ao completar "semprePor".
    semanaLeve: { aPartirDe: 3, semprePor: 6, exerciciosBaixando: 2 },
    // Janela da dor no joelho e das cargas baixadas, em dias.
    janelaDaDor: 14,
    // Constância mínima nas 2 últimas semanas da fase.
    constanciaMinima: 0.8,
    // Volta depois de uma pausa: tempo mínimo e prática menores.
    retorno: { semanasMinimas: 2, praticaMinima: 2 },
    // Dias sem treinar que levam de volta à Adaptação, como retorno.
    pausaQueLevaAoRetorno: 14,
    // Semanas além do mínimo até o app mostrar o que está travando a fase.
    folgaParaTravar: 2,
  },

  // Séries de aquecimento antes das válidas (só no plano de hipertrofia).
  aquecimentoEmSeries: false,

  // Aquecimento geral, nas orientações do treino em andamento.
  textoDoAquecimento: html`bike leve, mobilidade de quadril e tornozelo e uma série leve do primeiro exercício.`,

  // Cardio sugerido quando ainda não há nenhum escolhido no histórico.
  cardioPadrao: 'bicicleta',

  // Lembretes da tela de novo ciclo quando o ciclo anterior terminou bem e o
  // plano avança de fase.
  lembretesDoProximoCiclo(anterior, fase) {
    const lembretes = [];
    if (fase === 'construcao' && anterior.fase === 'adaptacao') {
      lembretes.push('Hora do check-up médico, se ainda não fez: ele libera o intervalado.');
    }
    if (fase === 'consolidacao') {
      lembretes.push('Hora da bioimpedância da passagem.');
      if (anterior.diasPorSemana < 4) lembretes.push('O plano sugere passar para 4 dias por semana.');
    }
    if (anterior.fase === 'leve') lembretes.push('Hora da bioimpedância antes da nova rodada.');
    return lembretes;
  },
};
