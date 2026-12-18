import { html } from '../../ui/html.js';

// O que muda do plano de hipertrofia para o de emagrecimento. Tudo o que o
// motor faz diferente de um plano para o outro passa por aqui, em vez de virar
// um "if" no gerador. Os valores abaixo reproduzem o site de origem.

export const regras = {
  // Na Hipertrofia, quantos compostos do começo ganham 1 série.
  compostosQueGanhamSerie: 3,

  // Fases que aceitam os tiros: só da Construção em diante, e nunca na semana
  // de alívio.
  fasesComTiros: ['construcao', 'consolidacao'],

  // Os principais do plano: na Hipertrofia eles podem ir para 6–10 repetições,
  // em vez de 8–12 ("Progressão de carga" do plano). Quem aplica isso é a opção
  // de dias por semana, pelo campo faixaCurtaNaHipertrofia de modelos.js — hoje
  // só a de 5 dias. Nas outras fases e nas outras opções eles ficam com 8–12.
  principaisDeFaixaCurta: ['agachamento-smith', 'supino-smith', 'stiff-smith', 'remada-baixa', 'supino-barra', 'remada-curvada-barra'],
  faixaCurta: { min: 6, max: 10 },

  // Prontidão: quando a fase acaba (js/treino/prontidao.js). A fase não tem
  // duração escolhida; estes são os números do plano.
  prontidao: {
    // Tempo mínimo em cada fase, em semanas.
    semanasMinimas: { adaptacao: 3, construcao: 4 },
    // Quantas vezes cada exercício da fase precisa ter sido feito.
    praticaMinima: 3,
    // Adaptação: fração dos exercícios sem nenhuma série abaixo da faixa nas
    // 2 últimas vezes.
    cargasFirmes: 0.8,
    // Construção: fração dos exercícios com força estimada maior que no
    // começo da fase.
    forcaSubindo: 2 / 3,
    // Semana de alívio: entra por cansaço depois de "aPartirDe" semanas de
    // Hipertrofia, e de qualquer jeito ao completar "semprePor".
    semanaLeve: { aPartirDe: 3, semprePor: 6, exerciciosBaixando: 2 },
    // Janela da dor articular e das cargas baixadas, em dias.
    janelaDaDor: 14,
    // Constância mínima nas 2 últimas semanas da fase.
    constanciaMinima: 0.8,
    // Volta depois de uma pausa: tempo mínimo e prática menores.
    retorno: { semanasMinimas: 2, praticaMinima: 2 },
    // Dias sem treinar que levam de volta à Readaptação, como retorno.
    pausaQueLevaAoRetorno: 14,
    // Semanas além do mínimo até o app mostrar o que está travando a fase.
    folgaParaTravar: 2,
  },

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
      lembretes.push('Antes da Construção: medir a cintura (meta: abaixo de 82,5 cm) e fazer a bioimpedância, se ainda não fez.');
      if (anterior.diasPorSemana < 4) lembretes.push('O plano sugere passar para 4 dias por semana, inferior e superior.');
    }
    if (fase === 'consolidacao') {
      lembretes.push('Hora da bioimpedância da passagem: ela decide a dieta e se dá para passar para 5 dias.');
      if (anterior.diasPorSemana < 4) lembretes.push('Nesta fase o plano pede 4 ou 5 dias por semana.');
    }
    if (anterior.fase === 'leve') lembretes.push('Hora das medidas e da bioimpedância antes da nova rodada.');
    return lembretes;
  },
};
