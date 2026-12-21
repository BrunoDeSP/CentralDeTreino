import { EXERCICIOS, buscarExercicio } from '../dados/exercicios.js';
import { cicloAtivo, buscarTreino, concluirTreino, desfazerSessao, letraDoTreino, nomeDoTreino, limparTreinosLivresSoltos } from './regras-do-ciclo.js';
import { usaCarga, avaliarExercicio, registroDe } from './progressao.js';
import {
  REGIOES_QUE_AQUECEM,
  regiaoDoAquecimento,
  seriesDeAquecimento,
  cargaDeAquecimento,
  temCargaDeTrabalho,
  PAUSA_DO_AQUECIMENTO,
} from './aquecimento.js';
import { doseSugerida } from './gerador.js';
import { regras } from '../planos/index.js';
import { hojeISO, diferencaDias } from '../util/datas.js';
import { REGIOES, tiposDeCardio, buscarCardio, MINUTOS_DE_CARDIO, NIVEL_DE_CARDIO, INTERVALADO } from '../dados/regioes.js';

// Treino em andamento: séries marcadas, cargas, repetições, pausa e cardio.
// É salvo a cada toque, então fechar o app no meio do treino não perde nada.
//
// Cada item tem duas listas de séries: `aquecimento` (as extras, que vêm
// antes) e `series` (as válidas). Só as válidas entram na progressão, no
// volume e no histórico — a progressão lê `item.series` e nunca o
// aquecimento. Regra completa em aquecimento.js.

export function sessaoAtual(estado) {
  return estado.sessaoEmAndamento ?? null;
}

// Letra da anilha e nome do treino em andamento (treinos começados antes
// desta versão só têm o id).
export function rotuloDaSessao(sessao) {
  return { letra: sessao.letra ?? sessao.treinoId, nome: sessao.nome ?? `Treino ${sessao.treinoId}` };
}

export function iniciarSessao(estado, treinoId) {
  const ciclo = cicloAtivo(estado);
  const treino = ciclo ? buscarTreino(ciclo, treinoId) : null;
  if (!treino) throw new Error(`O Treino ${treinoId} não faz parte do ciclo atual.`);
  const circuito = treino.formato === 'circuito';
  estado.sessaoEmAndamento = {
    cicloId: ciclo.id,
    treinoId,
    letra: letraDoTreino(treino),
    nome: nomeDoTreino(treino),
    fase: ciclo.fase ?? null,
    data: hojeISO(),
    iniciadaEm: Date.now(),
    circuito,
    itens: montarItens(estado, treino, circuito),
    pausa: null,
    cardio: cardioInicial(estado, treino),
  };
  ajustarAquecimento(estado, estado.sessaoEmAndamento);
  return estado.sessaoEmAndamento;
}

// Exercícios da sessão, com as séries válidas. Quem aquece é decidido depois,
// por ajustarAquecimento, que roda de novo a cada mudança na lista.
function montarItens(estado, treino, circuito) {
  return treino.exercicios
    .filter((item) => item.exercicioId)
    .map((item) => ({
      exercicioId: item.exercicioId,
      base: item.exercicioId,
      alvo: item.alvo,
      alvoBase: item.alvo,
      joelho: false,
      aquecimento: [],
      series: seriesIniciais(estado, item.exercicioId, item.alvo, circuito ? treino.voltas : item.series),
    }));
}

// Séries de aquecimento pela carga de trabalho registrada do exercício.
function aquecimentoInicial(estado, exercicioId, fase) {
  const exercicio = buscarExercicio(exercicioId);
  return seriesDeAquecimento({ exercicio, carga: registroDe(estado, exercicioId)?.carga ?? null, fase });
}

// Quem aquece hoje: o 1º exercício de cada região (inferior, superior e core)
// entre os que ainda faltam, **na ordem da tela** — composto ou isolado, tanto
// faz. A ordem muda no meio do treino: o aparelho estava ocupado, você arrastou
// outro para cima, trocou por outro exercício. O aquecimento acompanha, porque
// ele é de quem abre a região no dia, e não de um exercício fixo. Por isso roda
// de novo a cada mudança na lista, e não só na montagem da sessão.
//
// Duas travas, para nunca apagar o que já foi feito nem aquecer duas vezes:
//
// - **Região que já começou a aquecer fica onde está.** Se você já marcou uma
//   série de aquecimento, ela não some por causa de um arrasto, e o exercício
//   que subiu não ganha outro: a região já está aquecida.
// - **Exercício já fechado não ganha aquecimento novo.** Ele sobe para o alto
//   da lista quando acaba, mas aquecer depois não serve para nada.
//
// Devolve true quando mudou alguma coisa.
export function ajustarAquecimento(estado, sessao) {
  if (!regras.aquecimentoEmSeries || !sessao?.itens || sessao.circuito) return false;
  const fase = sessao.fase ?? 'construcao';
  const ordem = ordemDosCartoes(sessao);
  const comecou = (item) => listaDeSeries(item, true).some((serie) => serie.feita);

  const aquecidas = new Set(ordem
    .filter((i) => comecou(sessao.itens[i]))
    .map((i) => regiaoDoAquecimento(buscarExercicio(sessao.itens[i].exercicioId)))
    .filter(Boolean));

  const faltam = new Set(REGIOES_QUE_AQUECEM.filter((regiao) => !aquecidas.has(regiao)));
  const devem = new Set();
  for (const i of ordem) {
    const item = sessao.itens[i];
    if (itemConcluido(item)) continue;
    const regiao = regiaoDoAquecimento(buscarExercicio(item.exercicioId));
    if (!regiao || !faltam.has(regiao)) continue;
    faltam.delete(regiao);
    devem.add(i);
  }

  let mudou = false;
  sessao.itens.forEach((item, i) => {
    if (devem.has(i)) {
      if (temAquecimento(item)) return;
      item.aquecimento = aquecimentoInicial(estado, item.exercicioId, fase);
      mudou = mudou || item.aquecimento.length > 0;
    } else if (temAquecimento(item) && !comecou(item)) {
      item.aquecimento = [];
      mudou = true;
    }
  });
  return mudou;
}

// A lista de séries de um item: as de aquecimento ou as válidas.
export function listaDeSeries(item, aquecimento = false) {
  return (aquecimento ? item?.aquecimento : item?.series) ?? [];
}

export function temAquecimento(item) {
  return listaDeSeries(item, true).length > 0;
}

// Exercício fechado: todas as séries válidas marcadas, ou encerrado pelo
// joelho. O aquecimento não entra na conta, como no volume e na progressão.
export function itemConcluido(item) {
  if (!item) return false;
  return Boolean(item.joelho) || (item.series.length > 0 && item.series.every((serie) => serie.feita));
}

// A próxima série pendente de um exercício: [índice, aquecimento?], ou null
// quando não sobrou nada nele. O aquecimento vem antes das válidas; com as
// válidas todas marcadas não sobra nada, mesmo que alguma de aquecimento
// tenha ficado para trás.
export function proximaSerie(item) {
  if (!item || itemConcluido(item)) return null;
  const a = listaDeSeries(item, true).findIndex((serie) => !serie.feita);
  if (a >= 0) return [a, true];
  const s = item.series.findIndex((serie) => !serie.feita);
  return s >= 0 ? [s, false] : null;
}

// --- Ordem dos exercícios na tela ----------------------------------------------

// Os exercícios podem ser feitos fora da ordem: o que você abrir começa. Ao
// fechar um, ele sobe para o alto da lista, logo depois do último que já
// tinha fechado. Em cima fica o que já saiu, na ordem em que saiu; embaixo o
// que falta, na ordem do plano.
//
// `concluidoEm` é só um contador de quem fechou primeiro, guardado com a
// sessão para a ordem sobreviver a fechar o app. Desmarcar uma série apaga a
// marca, e o exercício volta para o lugar dele no plano.
export function anotarConclusao(sessao, i) {
  const item = sessao?.itens?.[i];
  if (!item) return;
  if (!itemConcluido(item)) {
    delete item.concluidoEm;
    return;
  }
  if (item.concluidoEm) return;
  item.concluidoEm = Math.max(0, ...sessao.itens.map((outro) => outro.concluidoEm ?? 0)) + 1;
}

// Índices dos exercícios na ordem em que a tela mostra os cartões: em cima o
// que já fechou, na ordem em que fechou; embaixo o que falta, na ordem do
// plano ou na que você montou arrastando (`ordem`).
export function ordemDosCartoes(sessao) {
  return sessao.itens
    .map((item, i) => ({ i, fechadoEm: item.concluidoEm ?? null, lugar: item.ordem ?? i }))
    .sort((a, b) => {
      if (a.fechadoEm && b.fechadoEm) return a.fechadoEm - b.fechadoEm;
      if (a.fechadoEm) return -1;
      if (b.fechadoEm) return 1;
      return a.lugar - b.lugar;
    })
    .map(({ i }) => i);
}

// Ordem escolhida a dedo no treino, arrastando os cartões. Vale para os que
// ainda faltam: o que já fechou continua no alto, na ordem em que saiu.
//
// Guarda um lugar em cada item, e não uma lista à parte, para a ordem andar
// junto com a sessão salva e sobreviver a fechar o app no meio do treino.
//
// Mudar a ordem muda quem aquece: o aquecimento é do 1º composto de cada região
// no dia, então ele passa para quem subiu (ver ajustarAquecimento).
export function reordenarItens(estado, sessao, ordemDosPendentes) {
  const pendentes = ordemDosPendentes
    .map(Number)
    .filter((i) => sessao.itens[i] && !itemConcluido(sessao.itens[i]));
  if (pendentes.length === 0) return false;
  const fechados = ordemDosCartoes(sessao).filter((i) => itemConcluido(sessao.itens[i]));
  [...fechados, ...pendentes].forEach((indice, lugar) => {
    sessao.itens[indice].ordem = lugar;
  });
  ajustarAquecimento(estado, sessao);
  return true;
}

// Pausa depois de concluir uma série: cerca de 1 min entre as de aquecimento,
// e a pausa normal das Configurações da última até a 1ª válida.
export function pausaDepoisDaSerie(sessao, i, s, aquecimento, pausaSegundos) {
  if (!aquecimento) return pausaSegundos;
  return s + 1 < listaDeSeries(sessao.itens[i], true).length ? PAUSA_DO_AQUECIMENTO : pausaSegundos;
}

function seriesIniciais(estado, exercicioId, alvo, quantidade) {
  const registro = registroDe(estado, exercicioId);
  const carga = usaCarga(buscarExercicio(exercicioId)) ? registro?.carga ?? null : null;
  return Array.from({ length: quantidade }, (_, indice) => ({ carga, reps: repsIniciais(registro, carga, indice, alvo), feita: false }));
}

// --- Trocar e acrescentar exercício no dia -------------------------------------

// Troca o exercício do cartão por outro. Sem destino, alterna entre o do
// plano e a alternativa dele (o atalho do "aparelho ocupado"); com destino,
// vale qualquer exercício do plano.
//
// Só antes da primeira série válida: o que já foi marcado fica do jeito que
// foi feito. O número de séries é o do dia (a fase já ajustou); a faixa vem
// do exercício que entra, porque um isolado não deve herdar a faixa do
// composto que ele substituiu. Cada exercício tem carga própria.
export function trocarExercicio(estado, sessao, i, destinoId = null) {
  const item = sessao.itens[i];
  if (!item || item.series.some((serie) => serie.feita)) return false;
  const atual = buscarExercicio(item.exercicioId);
  const alvoDaTroca = destinoId ?? (item.exercicioId === item.base ? atual?.alternativa : item.base);
  const destino = buscarExercicio(alvoDaTroca);
  if (!destino || destino.id === item.exercicioId) return false;
  item.exercicioId = destino.id;
  item.alvo = destino.id === item.base ? item.alvoBase : doseSugerida(destino.id).alvo;
  item.series = seriesIniciais(estado, destino.id, item.alvo, item.series.length);
  // O aquecimento era do exercício que saiu, com a carga dele: sai junto. Quem
  // aquece agora sai da regra de sempre — se quem entrou for o 1º composto da
  // região, ele ganha o aquecimento, com a carga que já está registrada nele.
  item.aquecimento = [];
  ajustarAquecimento(estado, sessao);
  return true;
}

// Exercícios que dá para pôr num cartão do treino, em seções, na ordem em que a
// tela mostra. Com um índice, é a troca do exercício daquele cartão; com null,
// é o "Fiz mais um exercício".
//
// Entra o banco inteiro, menos os 'fora' (aparelho que a academia não tem):
// dá para fazer um exercício que não está mais no plano. Ficam de fora os que
// já estão no treino do dia, para o treino não repetir o mesmo exercício.
//
// A ordem parte de quem está saindo: a alternativa do plano primeiro (em
// `alternativa`, que a tela mostra em cima), depois o mesmo grupo dele, o resto
// da região dele e por último as outras regiões. Em "Fiz mais um exercício" não
// há de quem partir, então vale só a região.
export function opcoesDeTroca(sessao, i = null) {
  const item = i === null ? null : sessao?.itens?.[i] ?? null;
  const saindo = item ? buscarExercicio(item.exercicioId) : null;
  const doPlano = item ? buscarExercicio(buscarExercicio(item.base)?.alternativa) : null;
  const alternativa = doPlano && doPlano.id !== saindo?.id ? doPlano : null;
  const jaNoTreino = new Set((sessao?.itens ?? []).map((outro) => outro.exercicioId));

  const disponiveis = EXERCICIOS.filter((exercicio) => ['liberado', 'alternativa'].includes(exercicio.status)
    && exercicio.id !== saindo?.id
    && exercicio.id !== alternativa?.id
    && !jaNoTreino.has(exercicio.id));

  const porNome = (a, b) => a.nome.localeCompare(b.nome, 'pt-BR');
  const jaListados = new Set();
  const secoes = [];
  const juntar = (nome, itens) => {
    const novos = itens.filter((exercicio) => !jaListados.has(exercicio.id));
    if (novos.length === 0) return;
    for (const exercicio of novos) jaListados.add(exercicio.id);
    secoes.push({ id: `escolha-${secoes.length}`, nome, itens: novos.sort(porNome) });
  };

  if (saindo) juntar(saindo.grupo, disponiveis.filter((exercicio) => exercicio.grupo === saindo.grupo));
  const regioes = REGIOES.filter((regiao) => regiao.id !== 'cardio');
  const daRegiao = regioes.filter((regiao) => regiao.id === saindo?.regiao);
  for (const regiao of [...daRegiao, ...regioes.filter((regiao) => !daRegiao.includes(regiao))]) {
    juntar(regiao.nome, disponiveis.filter((exercicio) => exercicio.regiao === regiao.id));
  }
  return { saindo, alternativa, secoes };
}

// Acrescenta um exercício ao treino do dia, no fim da lista. Serve para o que
// você fez além do planejado: entra com a dose do plano e conta na progressão
// como qualquer outro. Não vira exercício da fase: o ciclo não muda.
export function acrescentarExercicio(estado, sessao, exercicioId) {
  const exercicio = buscarExercicio(exercicioId);
  if (!exercicio || sessao.itens.some((item) => item.exercicioId === exercicioId)) return false;
  const { series, alvo } = doseSugerida(exercicioId);
  const quantas = sessao.circuito ? (sessao.itens[0]?.series.length ?? series) : series;
  sessao.itens.push({
    exercicioId,
    base: exercicioId,
    alvo,
    alvoBase: alvo,
    joelho: false,
    aquecimento: [],
    series: seriesIniciais(estado, exercicioId, alvo, quantas),
    ordem: sessao.itens.length,
    aMais: true,
  });
  ajustarAquecimento(estado, sessao);
  return true;
}

// Tira um exercício que foi acrescentado por engano. Só enquanto nada foi
// marcado nele, e só os acrescentados: os do plano ficam.
export function tirarExercicioAMais(estado, sessao, i) {
  const item = sessao.itens[i];
  if (!item?.aMais || item.series.some((serie) => serie.feita) || item.joelho) return false;
  sessao.itens.splice(i, 1);
  ajustarAquecimento(estado, sessao);
  return true;
}

// --- Joelho ----------------------------------------------------------------------

// Joelho incomodou (dor acima de 3 de 10 ou falha): encerra o exercício no dia.
export function encerrarPorJoelho(sessao, i) {
  if (!sessao.itens[i]) return;
  sessao.itens[i].joelho = true;
  anotarConclusao(sessao, i);
}

export function retomarExercicio(sessao, i) {
  if (!sessao.itens[i]) return;
  sessao.itens[i].joelho = false;
  anotarConclusao(sessao, i);
}

// --- Cardio ----------------------------------------------------------------------

// Cardio do treino: tipo da última vez, minutos sugeridos pela progressão e,
// nos dias de intervalado, o número de tiros (só depois do check-up).
function cardioInicial(estado, treino) {
  if (!treino.cardio) return null;
  const meta = { ...treino.cardio, chave: treino.cardio.chave ?? 'fim' };
  const opcoes = tiposDeCardio(meta.chave);
  const anteriores = estado.ciclos
    .flatMap((ciclo) => ciclo.sessoes)
    .filter((sessao) => sessao.cardio)
    .sort((a, b) => a.data.localeCompare(b.data));
  const ultimo = anteriores.filter((sessao) => opcoes.some((tipo) => tipo.id === sessao.cardio.tipo)).at(-1)?.cardio;
  const tipo = ultimo?.tipo ?? opcoes[0]?.id ?? regras.cardioPadrao;
  const sugerido = sugestaoDeMinutos(estado, meta);
  const planejado = Boolean(meta.intervalado);
  return {
    chave: meta.chave,
    tipo,
    minutos: sugerido,
    sugerido,
    nivel: ultimoNivel(anteriores, tipo),
    meta,
    tiros: planejado && estado.configuracoes?.checkupFeito ? tirosDoIntervalado(estado) : null,
    semCheckup: planejado && !estado.configuracoes?.checkupFeito,
    timer: null,
    feito: false,
  };
}

export function sugestaoDeMinutos(estado, meta) {
  const [minimo, maximo] = meta.minutos;
  const guardado = estado.progressaoCardio?.[meta.chave ?? 'fim']?.sugerido;
  return Math.min(maximo, Math.max(minimo, Number.isFinite(guardado) ? guardado : minimo));
}

export function tirosDoIntervalado(estado) {
  const guardado = estado.progressaoCardio?.intervalado?.tiros;
  return Math.min(INTERVALADO.tirosMax, Math.max(INTERVALADO.tirosMin, Number.isFinite(guardado) ? guardado : INTERVALADO.tirosMin));
}

function ultimoNivel(anteriores, tipo) {
  return anteriores.filter((sessao) => sessao.cardio.tipo === tipo && Number.isFinite(sessao.cardio.nivel)).at(-1)?.cardio.nivel ?? null;
}

// O intervalado só vale nos tipos que aceitam tiro (bike, bike horizontal, elíptico).
export function intervaladoAtivo(cardio) {
  return Boolean(cardio?.tiros) && Boolean(buscarCardio(cardio.tipo)?.intervalado);
}

export function definirCardio(sessao, campos, estado = null) {
  if (!sessao?.cardio) return;
  const cardio = sessao.cardio;
  if ('tipo' in campos && campos.tipo !== cardio.tipo) {
    cardio.timer = null;
    if (estado) {
      const anteriores = estado.ciclos.flatMap((ciclo) => ciclo.sessoes).filter((s) => s.cardio).sort((a, b) => a.data.localeCompare(b.data));
      cardio.nivel = ultimoNivel(anteriores, campos.tipo);
    }
  }
  Object.assign(cardio, campos);
  const { min, max } = MINUTOS_DE_CARDIO;
  cardio.minutos = Math.min(max, Math.max(min, Math.round(Number(cardio.minutos) || min)));
  if (cardio.nivel !== null && cardio.nivel !== undefined) {
    const nivel = Math.round(Number(cardio.nivel));
    cardio.nivel = Number.isFinite(nivel) && nivel > 0 ? Math.min(NIVEL_DE_CARDIO.max, Math.max(NIVEL_DE_CARDIO.min, nivel)) : null;
  }
}

export function iniciarIntervalado(sessao) {
  if (sessao?.cardio) sessao.cardio.timer = { inicioEm: Date.now() };
}

export function pararIntervalado(sessao) {
  if (sessao?.cardio) sessao.cardio.timer = null;
}

// Onde o intervalado está: tiro, fase (forte, leve ou fim) e segundos que faltam.
export function momentoDoIntervalado(cardio, agora = Date.now()) {
  const { forte, leve } = INTERVALADO;
  const ciclo = forte + leve;
  const total = cardio.tiros * ciclo;
  const passados = Math.max(0, (agora - cardio.timer.inicioEm) / 1000);
  if (passados >= total) return { fase: 'fim', tiro: cardio.tiros, tiros: cardio.tiros, restante: 0, chave: 'fim' };
  const tiro = Math.floor(passados / ciclo) + 1;
  const noTiro = passados % ciclo;
  const fase = noTiro < forte ? 'forte' : 'leve';
  const restante = Math.ceil(fase === 'forte' ? forte - noTiro : ciclo - noTiro);
  return { fase, tiro, tiros: cardio.tiros, restante, chave: `${tiro}-${fase}` };
}

// --- Séries ------------------------------------------------------------------------

// Começa com o que ela fez na última vez com a mesma carga; senão, com o mínimo da meta.
function repsIniciais(registro, carga, indice, alvo) {
  const ultima = registro?.ultima;
  if (ultima && Number.isFinite(ultima.reps[indice]) && (ultima.cargas[indice] ?? null) === carga && ultima.alvo?.medida === alvo.medida) {
    return ultima.reps[indice];
  }
  return alvo.min;
}

// Ordem das séries: exercício por exercício, ou volta por volta no circuito.
// Em cada exercício, as séries de aquecimento vêm antes das válidas.
// Exercícios encerrados pelo joelho saem da fila.
export function ordemDasSeries(sessao) {
  const ordem = [];
  if (sessao.circuito) {
    const voltas = Math.max(0, ...sessao.itens.map((item) => item.series.length));
    for (let volta = 0; volta < voltas; volta++) {
      sessao.itens.forEach((item, i) => {
        if (!item.joelho && volta < item.series.length) ordem.push([i, volta, false]);
      });
    }
  } else {
    sessao.itens.forEach((item, i) => {
      if (item.joelho) return;
      listaDeSeries(item, true).forEach((_, s) => ordem.push([i, s, true]));
      item.series.forEach((_, s) => ordem.push([i, s, false]));
    });
  }
  return ordem;
}

// Próxima série a fazer: [índice do exercício, índice da série, aquecimento?],
// ou null se acabou.
export function serieAtual(sessao) {
  return ordemDasSeries(sessao).find(([i, s, aq]) => !listaDeSeries(sessao.itens[i], aq)[s].feita) ?? null;
}

export function progresso(sessao) {
  let feitas = 0;
  let total = 0;
  for (const item of sessao.itens) {
    const marcadas = item.series.filter((serie) => serie.feita).length;
    feitas += marcadas;
    total += item.joelho ? marcadas : item.series.length;
  }
  return { feitas, total };
}

export function alternarSerie(sessao, i, s, aquecimento = false) {
  const serie = listaDeSeries(sessao.itens[i], aquecimento)[s];
  serie.feita = !serie.feita;
  anotarConclusao(sessao, i);
  return serie.feita;
}

// Ajusta a carga ou as repetições de uma série.
//
// Numa série válida, a carga nova vale também para as seguintes do mesmo
// exercício que ainda não foram feitas, e o aquecimento acompanha, porque é um
// percentual dela. Numa série de aquecimento, vale só para ela: cada uma tem o
// seu percentual, e mexer nelas nunca muda as válidas.
export function definirValor(sessao, i, s, campo, valor, aquecimento = false) {
  const item = sessao.itens[i];
  const series = listaDeSeries(item, aquecimento);
  const limpo = Number.isFinite(valor) ? Math.max(0, Math.round(valor * 100) / 100) : null;
  if (campo !== 'carga') {
    series[s].reps = limpo ?? 0;
    return;
  }
  if (aquecimento) {
    series[s].carga = limpo;
    return;
  }
  for (let k = s; k < series.length; k++) {
    if (k === s || !series[k].feita) series[k].carga = limpo;
  }
  recalcularAquecimento(item, limpo);
}

// A carga de trabalho do dia mudou antes de aquecer: as séries de aquecimento
// acompanham. Depois de aquecer, ficam como estão. As que não têm percentual
// (sem carga registrada ou barra assistida) são encontradas no esforço, não
// calculadas, por isso não mudam.
function recalcularAquecimento(item, carga) {
  const aquecimento = listaDeSeries(item, true);
  if (aquecimento.length === 0 || aquecimento.some((serie) => serie.feita)) return;
  const exercicio = buscarExercicio(item.exercicioId);
  if (!temCargaDeTrabalho(exercicio, carga)) return;
  for (const serie of aquecimento) {
    if (serie.percentual) serie.carga = cargaDeAquecimento(carga, serie.percentual, exercicio.incremento);
  }
}

// Quanto cada toque no + ou − muda o valor.
export function passoDoCampo(campo, exercicio, alvo) {
  if (campo === 'carga') return exercicio?.incremento || 1;
  return alvo.medida === 'segundos' ? 5 : 1;
}

// `inicioEm` guarda o tamanho da pausa: a barra do rodapé esvazia por
// (fimEm - agora) / (fimEm - inicioEm). O +15 e o −15 mexem só no fim, e a
// barra acompanha sozinha.
export function iniciarPausa(sessao, segundos) {
  const agora = Date.now();
  sessao.pausa = { inicioEm: agora, fimEm: agora + segundos * 1000 };
  return sessao.pausa;
}

export function ajustarPausa(sessao, segundos) {
  if (!sessao.pausa) return null;
  sessao.pausa.fimEm = Math.max(Date.now(), sessao.pausa.fimEm + segundos * 1000);
  return sessao.pausa;
}

export function encerrarPausa(sessao) {
  sessao.pausa = null;
}

export function pausaAtiva(sessao) {
  return Boolean(sessao?.pausa && sessao.pausa.fimEm > Date.now());
}

// --- Fim do treino -------------------------------------------------------------------

// Fecha o treino: registra no histórico do ciclo e atualiza a progressão de
// cada exercício e do cardio. Devolve o necessário para desfazer logo em seguida.
export function finalizarSessao(estado) {
  const sessao = estado.sessaoEmAndamento;
  if (!sessao) throw new Error('Nenhum treino em andamento.');
  const ciclo = estado.ciclos.find((c) => c.id === sessao.cicloId) ?? null;
  const registro = ciclo ? concluirTreino(ciclo, sessao.treinoId, sessao.data) : null;
  if (registro) {
    // Vale o nome que o treino tinha quando ela começou: se o plano mudou no
    // meio, o histórico mostra o treino que ela de fato fez.
    registro.letra = sessao.letra ?? registro.letra;
    registro.nome = sessao.nome ?? registro.nome;
    // "base" só aparece quando o exercício feito não é o da linha do plano
    // (troca pela alternativa ou por outro do banco): a carga fica no que foi
    // feito, que é outro aparelho, e a linha do plano fica guardada aqui.
    registro.series = sessao.itens.map((item) => ({
      exercicioId: item.exercicioId,
      alvo: item.alvo,
      ...(item.base && item.base !== item.exercicioId ? { base: item.base } : {}),
      ...(item.joelho ? { joelho: true } : {}),
      series: item.series.filter((serie) => serie.feita).map(({ carga, reps }) => ({ carga, reps })),
    }));
  }
  const cardio = sessao.cardio;
  const intervalado = cardio?.feito && intervaladoAtivo(cardio);
  if (registro && cardio?.feito) {
    registro.cardio = {
      chave: cardio.chave,
      tipo: cardio.tipo,
      minutos: cardio.minutos,
      nivel: cardio.nivel ?? null,
      ...(intervalado ? { tiros: cardio.tiros } : {}),
    };
  }

  const congelar = (ciclo?.fase ?? sessao.fase) === 'leve';
  const progressaoAntes = {};
  const mudancas = [];
  for (const item of sessao.itens) {
    const anterior = registroDe(estado, item.exercicioId);
    const novo = avaliarExercicio(item, buscarExercicio(item.exercicioId), anterior, sessao.data, { congelar });
    if (!novo) continue;
    progressaoAntes[item.exercicioId] = anterior;
    estado.progressao[item.exercicioId] = novo;
    mudancas.push({ exercicioId: item.exercicioId, decisao: novo.decisao, carga: novo.carga });
  }

  // Cardio: completou os minutos sugeridos = 5 min a mais, no máximo 1 vez por semana.
  estado.progressaoCardio ??= {};
  const cardioAntes = JSON.parse(JSON.stringify(estado.progressaoCardio));
  if (cardio?.feito) {
    const guardado = estado.progressaoCardio[cardio.chave] ?? {};
    const podeSubir = !guardado.subiuEm || diferencaDias(guardado.subiuEm, sessao.data) >= 7;
    estado.progressaoCardio[cardio.chave] = cardio.minutos >= cardio.sugerido && podeSubir
      ? { sugerido: Math.min(cardio.meta.minutos[1], cardio.sugerido + MINUTOS_DE_CARDIO.passo), subiuEm: sessao.data }
      : { ...guardado, sugerido: cardio.sugerido };
    if (intervalado) {
      estado.progressaoCardio.intervalado = { tiros: Math.min(INTERVALADO.tirosMax, cardio.tiros + 1) };
    }
  }

  estado.sessaoEmAndamento = null;
  return { sessao, registro, cicloId: ciclo?.id ?? null, progressaoAntes, cardioAntes, mudancas };
}

// Desfaz a finalização: devolve a progressão, tira o treino do histórico e reabre o treino.
export function desfazerFinalizacao(estado, { sessao, registro, cicloId, progressaoAntes, cardioAntes }) {
  for (const [id, anterior] of Object.entries(progressaoAntes)) {
    if (anterior) estado.progressao[id] = anterior;
    else delete estado.progressao[id];
  }
  if (cardioAntes) estado.progressaoCardio = cardioAntes;
  const ciclo = estado.ciclos.find((c) => c.id === cicloId);
  if (ciclo && registro) desfazerSessao(ciclo, registro.id);
  estado.sessaoEmAndamento = { ...sessao, pausa: null };
}

export function cancelarSessao(estado) {
  const sessao = estado.sessaoEmAndamento;
  estado.sessaoEmAndamento = null;
  if (sessao) limparTreinosLivresSoltos(estado.ciclos?.find((ciclo) => ciclo.id === sessao.cicloId) ?? null);
}
