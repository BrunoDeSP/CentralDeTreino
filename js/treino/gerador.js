import { buscarExercicio } from '../dados/exercicios.js';
import { regras } from '../planos/index.js';
import { indicesComAquecimento, quantasDeAquecimento } from './aquecimento.js';
import {
  OPCOES,
  DIAS_DE_CARDIO,
  DESCANSO,
  DIAS_A_MAIS,
  GRUPOS_A_MAIS,
  buscarModelo,
  linhasDoTreino,
  focoDoTreino,
  nomeDoModelo,
} from '../dados/modelos.js';

// Monta os treinos de um ciclo a partir dos dias por semana e da fase.
//
// O motor é o mesmo para os dois perfis: os treinos, os exercícios e os tipos
// de cardio vêm do plano ativo (js/planos/), e o que muda de um plano para o
// outro vem do regras.js dele.
//
// As tabelas de modelos.js trazem as séries da 2ª fase (Construção). Aqui elas
// viram as da fase: 1ª fase = 2 séries em tudo; 3ª fase = +1 série nos
// primeiros compostos (quantos, cada plano diz em compostosQueGanhamSerie, até
// 4); semana leve = metade das séries da 3ª fase. Os exercícios que entram na
// semana 5 só aparecem a partir da Construção; antes disso vale o exercício da
// linha (só o plano de hipertrofia usa isso).

// Cada treino da semana leva a cor de uma anilha olímpica, na ordem em que
// aparece: A vermelha, B azul, C amarela, D verde, E branca, F preta. Os dias
// a mais continuam a sequência, por isso a semana nunca repete uma cor.
const LETRAS = ['A', 'B', 'C', 'D', 'E', 'F'];

const letraDaPosicao = (posicao) => LETRAS[Math.min(posicao, LETRAS.length - 1)];

// A letra sai do modelo quando ele tem uma (plano de emagrecimento, em que o
// Treino E é sempre o E); se não tem, sai da posição na semana (hipertrofia).
const letraDoModelo = (chave, posicao) => buscarModelo(chave)?.letra ?? letraDaPosicao(posicao);

export function montarTreinos({ diasPorSemana, fase = 'construcao' }) {
  const opcao = OPCOES[diasPorSemana];
  if (!opcao) throw new Error(`Não existe plano para ${diasPorSemana} dia(s) por semana.`);
  return opcao.sequencia.map((chave, posicao) => {
    const letra = letraDoModelo(chave, posicao);
    return {
      id: letra,
      letra,
      nome: nomeDoModelo(chave),
      foco: focoDoTreino(chave),
      modelo: chave,
      ...montarConteudo(chave, {
        versao: diasPorSemana,
        dias: diasPorSemana,
        fase,
        intervalado: intervaladoDoTreino(chave, opcao, fase),
        maisSeries: opcao.maisSeries ?? 0,
      }),
    };
  });
}

// Treino de um dia a mais na semana (botão "Adicionar treino").
//
// - posicao: quantos dias a mais já foram adicionados nesta semana (0 = o primeiro).
// - vezesDoGrupo: quantos Inferiores (ou Superiores) a mais já foram feitos no
//   ciclo; decide se agora é o A ou o B.
// - intervaladoLivre: a semana ainda não tem intervalado (acontece quando a
//   opção de dias por semana não tem um treino com tiros).
//
// Ele é montado como se o novo total de dias tivesse sido escolhido desde o
// começo: aquecimento, cardio no fim e séries a mais seguem esse total.
// Inferior e Superior usam a versão de 4 dias, com a última linha, já que a
// semana não tem o dia de Cardio + core.
export function montarExtra({ diasPorSemana, fase = 'construcao', posicao, semana, vezesDoGrupo = 0, intervaladoLivre = false, id }) {
  const item = (DIAS_A_MAIS[diasPorSemana] ?? [])[posicao];
  if (!item) return null;
  const total = diasPorSemana + posicao + 1;
  const grupo = item.grupo ?? null;
  const chave = grupo ? GRUPOS_A_MAIS[grupo].chaves[vezesDoGrupo % 2] : item.chave;
  const opcaoDoTotal = OPCOES[total];
  // Inferior e Superior que entram numa semana de corpo inteiro podem ter nome
  // e anilha próprios (as anilhas I e S do plano de emagrecimento).
  const comoExtra = grupo ? GRUPOS_A_MAIS[grupo].comoExtra?.[chave] ?? null : null;
  // Um dia só de cardio é o melhor lugar para os tiros: não tem perna nenhuma.
  const noCardioLongo = regras.tirosNoCardioLongo && Boolean(DIAS_DE_CARDIO[chave]);
  const intervalado = regras.fasesComTiros.includes(fase)
    && ((intervaladoLivre && (opcaoDoTotal?.intervalado === chave || noCardioLongo))
      || (fase === 'consolidacao' && chave === opcaoDoTotal?.intervaladoExtra));

  return {
    id,
    letra: comoExtra?.letra ?? letraDoModelo(chave, diasPorSemana + posicao),
    nome: comoExtra?.nome ?? nomeDoModelo(chave),
    foco: comoExtra?.foco ?? focoDoTreino(chave),
    modelo: chave,
    ...montarConteudo(chave, {
      versao: grupo ? 4 : total,
      dias: total,
      fase,
      intervalado,
      maisSeries: opcaoDoTotal?.maisSeries ?? 0,
    }),
    extra: { semana, posicao, grupo, origem: chave },
  };
}

// Nomes da ordem dos dias a mais, para mostrar na tela do ciclo.
export function ordemDosDiasAMais(diasPorSemana) {
  return (DIAS_A_MAIS[diasPorSemana] ?? []).map((item) => {
    if (item.grupo) return GRUPOS_A_MAIS[item.grupo].nome;
    return buscarModelo(item.chave)?.rotuloNaOrdem ?? nomeDoModelo(item.chave);
  });
}

// Na 3ª fase o plano aceita um 2º dia de tiros na semana.
function intervaladoDoTreino(chave, opcao, fase) {
  if (!opcao || !regras.fasesComTiros.includes(fase)) return false;
  return chave === opcao.intervalado || (fase === 'consolidacao' && chave === opcao.intervaladoExtra);
}

// Exercícios, séries, aquecimento e cardio de um treino.
// - versao: dias por semana cujas linhas valem (com 5 ou 6, as linhas "so4" saem).
// - dias: dias por semana, que decidem o aquecimento geral e os minutos do cardio no fim.
// - maisSeries: quantos exercícios do começo levam 1 série a mais.
function montarConteudo(chave, { versao, dias, fase, intervalado, maisSeries = 0 }) {
  const modelo = buscarModelo(chave);
  const diaDeCardio = DIAS_DE_CARDIO[chave] ?? null;
  const linhas = linhasDoTreino(chave).filter((linha) => !(linha.so4 && versao >= 5));
  let compostos = 0;
  const exercicios = linhas.map((linha, ordem) => {
    const exercicioId = fase !== 'adaptacao' && linha.semana5 ? linha.semana5 : linha.id;
    const exercicio = buscarExercicio(exercicioId);
    const ehComposto = exercicio?.tipo === 'composto';
    const principal = ehComposto && compostos < regras.compostosQueGanhamSerie;
    if (ehComposto) compostos += 1;
    return {
      exercicioId,
      series: seriesDaFase(linha.series, fase, { principal, reforco: ordem < maisSeries }),
      alvo: { min: linha.min, max: linha.max, medida: exercicio?.medida === 'segundos' ? 'segundos' : 'reps' },
    };
  });

  // Séries de aquecimento no 1º composto de cada região (regra em
  // aquecimento.js), nos planos que as usam. O número vale para quem já tem
  // carga registrada; sem carga, é sempre 1 série fácil.
  if (regras.aquecimentoEmSeries) {
    const aquece = new Set(indicesComAquecimento(exercicios.map((item) => item.exercicioId)));
    exercicios.forEach((item, i) => {
      if (aquece.has(i)) item.aquecer = quantasDeAquecimento(fase);
    });
  }

  return {
    tipo: diaDeCardio && exercicios.length === 0 ? 'cardio' : 'musculacao',
    formato: 'series',
    voltas: null,
    descanso: DESCANSO,
    aquecimento: diaDeCardio ? null : dias <= 3 ? 10 : 5,
    cardio: {
      chave: diaDeCardio?.chave ?? 'fim',
      minutos: diaDeCardio?.minutos ?? modelo?.cardio ?? OPCOES[dias]?.cardio ?? [10, 20],
      ritmo: modelo?.ritmo ?? 'moderado',
      intervalado,
      primeiro: Boolean(diaDeCardio?.primeiro),
      como: diaDeCardio?.como ?? null,
    },
    exercicios,
  };
}

function seriesDaFase(base, fase, { principal, reforco }) {
  if (fase === 'adaptacao') return 2;
  const comReforco = reforco ? Math.min(4, base + 1) : base;
  const terceiraFase = principal ? Math.min(4, comReforco + 1) : comReforco;
  if (fase === 'consolidacao') return terceiraFase;
  if (fase === 'leve') return Math.max(1, Math.ceil(terceiraFase / 2));
  return comReforco;
}

// Prévia usada na tela de novo ciclo.
export function resumoDoModelo(diasPorSemana) {
  const opcao = OPCOES[diasPorSemana];
  if (!opcao) return null;
  return {
    nome: opcao.nome,
    descricao: opcao.descricao,
    tempo: opcao.tempo,
    cardio: opcao.cardio,
    treinos: opcao.sequencia.map((chave, posicao) => ({
      id: letraDoModelo(chave, posicao),
      nome: nomeDoModelo(chave),
      foco: focoDoTreino(chave),
    })),
  };
}
