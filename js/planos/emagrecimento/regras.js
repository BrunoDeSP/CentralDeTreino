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
      lembretes.push('Hora da bioimpedância da semana 8.');
      if (anterior.diasPorSemana < 4) lembretes.push('O plano sugere passar para 4 dias por semana.');
    }
    if (anterior.fase === 'leve') lembretes.push('Hora da bioimpedância antes da nova rodada.');
    return lembretes;
  },
};
