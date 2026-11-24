import { html } from '../../ui/html.js';

// O que muda do plano de hipertrofia para o de emagrecimento. Tudo o que o
// motor faz diferente de um plano para o outro passa por aqui, em vez de virar
// um "if" no gerador. Os valores abaixo reproduzem o site de origem.

export const regras = {
  // Na Hipertrofia, quantos compostos do começo ganham 1 série.
  compostosQueGanhamSerie: 3,

  // Fases que aceitam os tiros: só da semana 5 em diante, e nunca na semana
  // de alívio.
  fasesComTiros: ['construcao', 'consolidacao'],

  // A caminhada longa é o melhor dia para os tiros: não tem perna nenhuma.
  tirosNoCardioLongo: true,

  // Séries de aquecimento antes das válidas, no 1º composto de cada região.
  aquecimentoEmSeries: true,

  // Aquecimento geral, nas orientações do treino em andamento.
  textoDoAquecimento: html`5 min leves na esteira ou bike são opcionais. O aquecimento que conta já está nas séries marcadas como <em>aquecimento</em>, no 1º composto de cada região.`,

  // Cardio sugerido quando ainda não há nenhum escolhido no histórico.
  cardioPadrao: 'esteira',

  // Lembretes da tela de novo ciclo quando o ciclo anterior terminou bem e o
  // plano avança de fase.
  lembretesDoProximoCiclo(anterior, fase) {
    const lembretes = [];
    if (fase === 'construcao' && anterior.fase === 'adaptacao') {
      lembretes.push('Checagem da semana 4: medir a cintura (meta: abaixo de 82,5 cm) e fazer a bioimpedância, se ainda não fez.');
      if (anterior.diasPorSemana < 4) lembretes.push('O plano sugere passar para 4 dias por semana, inferior e superior.');
    }
    if (fase === 'consolidacao') {
      lembretes.push('Hora da bioimpedância da semana 8: ela decide a dieta e se dá para passar para 5 dias.');
      if (anterior.diasPorSemana < 4) lembretes.push('Nesta fase o plano pede 4 ou 5 dias por semana.');
    }
    if (anterior.fase === 'leve') lembretes.push('Hora das medidas e da bioimpedância antes da nova rodada.');
    return lembretes;
  },
};
