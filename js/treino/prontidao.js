import { EXERCICIOS, buscarExercicio } from '../dados/exercicios.js';
import { FASES, PROXIMA_FASE, buscarFase } from '../dados/modelos.js';
import { regras } from '../planos/index.js';
import { hojeISO, somarDias, diferencaDias, dataCurta } from '../util/datas.js';
import { plural } from '../util/texto.js';

// Prontidão: quando a fase acaba.
//
// A fase não tem duração escolhida. Ela continua até a pessoa cumprir todos os
// critérios da passagem, calculados com o que o app já registra. Os números de
// cada plano ficam em js/planos/<perfil>/regras.js, no objeto "prontidao";
// aqui fica só a conta.
//
// Os 5 critérios (Adaptação e Construção):
//
//   1. tempo       dias desde o início da fase ≥ 7 × tempo mínimo
//   2. pratica     cada exercício da fase feito N vezes ou mais
//   3. cargas      Adaptação: firmes (nada abaixo da faixa nas 2 últimas vezes)
//                  Construção: subindo (força estimada maior que no começo)
//   4. dor         nenhuma dor articular marcada nas últimas 2 semanas
//   5. constancia  80% ou mais nas 2 últimas semanas da fase
//
// Na Consolidação não há passagem por prontidão: a semana leve entra por
// cansaço depois de algumas semanas, ou ao completar o teto. A semana leve
// fecha com 7 dias. Mais de 2 semanas sem treinar leva de volta à Adaptação,
// marcada como retorno (tempo mínimo e prática menores).
//
// Por que esses critérios: tendões se adaptam mais devagar que o músculo
// (Mersmann 2021), em quem não treinava a carga do agachamento parou de variar
// entre a 3ª e a 4ª sessão (Silva-Batista 2011) e a semana leve costuma vir a
// cada 4 a 6 semanas (Bell 2023, Rogerson 2024).

const DIAS_DA_SEMANA = 7;

// Fórmula de Epley: carga × (1 + repetições ÷ 30).
export function forcaEstimada({ series }) {
  const comCarga = series.filter((serie) => Number.isFinite(serie.carga) && serie.carga > 0);
  if (comCarga.length) return Math.max(...comCarga.map((serie) => serie.carga * (1 + (serie.reps ?? 0) / 30)));
  return Math.max(0, ...series.map((serie) => serie.reps ?? 0));
}

export function cicloDaProntidao(estado) {
  const ativo = estado.ciclos?.find((ciclo) => ciclo.id === estado.cicloAtivoId) ?? null;
  return ativo ?? [...(estado.ciclos ?? [])].reverse().find((ciclo) => ciclo.status === 'encerrado') ?? null;
}

export function ultimoTreino(estado) {
  return (estado.ciclos ?? []).flatMap((ciclo) => (ciclo.sessoes ?? []).map((sessao) => sessao.data)).sort().at(-1) ?? null;
}

// Início da fase do ciclo. Ciclos antigos, salvos antes do campo, caem no
// início do próprio ciclo (a migração do estado já preenche o certo).
export function inicioDaFase(ciclo) {
  return ciclo?.inicioDaFase ?? ciclo?.inicio ?? null;
}

// Mais de N dias sem treinar: o plano manda voltar pela Adaptação.
export function pausaLonga(estado, data = hojeISO()) {
  const ultimo = ultimoTreino(estado);
  if (!ultimo) return null;
  const dias = diferencaDias(ultimo, data);
  return dias > regras.prontidao.pausaQueLevaAoRetorno ? { dias, ultimoTreino: ultimo } : null;
}

// Tempo mínimo e prática mínima da fase, já com o desconto do retorno. A
// semana leve dura 1 semana, e o mínimo da Consolidação é o ponto em que a
// semana leve já pode entrar por cansaço: os dois servem só para a tela.
function exigencias(fase, retorno) {
  const { semanasMinimas, praticaMinima, retorno: doRetorno, semanaLeve } = regras.prontidao;
  if (fase === 'leve') return { semanas: 1, pratica: praticaMinima };
  if (fase === 'consolidacao') return { semanas: semanaLeve.aPartirDe, pratica: praticaMinima };
  if (retorno) return { semanas: doRetorno.semanasMinimas, pratica: doRetorno.praticaMinima };
  return { semanas: semanasMinimas[fase] ?? semanasMinimas.construcao, pratica: praticaMinima };
}

// --- Leitura do histórico ------------------------------------------------------

function sessoesEntre(estado, de, ate) {
  return (estado.ciclos ?? [])
    .flatMap((ciclo) => (ciclo.sessoes ?? []).map((sessao) => ({ ...sessao, cicloId: ciclo.id })))
    .filter((sessao) => sessao.data >= de && sessao.data <= ate)
    .sort((a, b) => a.data.localeCompare(b.data));
}

// Um registro por exercício por treino, do mais antigo ao mais recente. Itens
// encerrados pela dor entram mesmo sem série feita, para o critério da dor.
function registrosEntre(estado, de, ate) {
  return sessoesEntre(estado, de, ate).flatMap((sessao) =>
    (sessao.series ?? []).map((item) => ({
      data: sessao.data,
      exercicioId: item.exercicioId,
      base: item.base ?? null,
      series: item.series ?? [],
      alvo: item.alvo ?? null,
      joelho: Boolean(item.joelho),
    })));
}

// Ids que contam como prática do exercício: ele, a alternativa dele e os que
// saíram apontando para ele (contaComo). Quem trocou pela alternativa ou acabou
// de passar pela troca de exercícios não perde a prática.
//
// A troca por outro exercício do banco não cabe nesta lista, porque o destino é
// qualquer um: ela entra pelo campo "base" do registro, em contaNaPratica.
export function idsQueContam(exercicioId) {
  const exercicio = buscarExercicio(exercicioId);
  const ids = new Set([exercicioId]);
  if (exercicio?.alternativa) ids.add(exercicio.alternativa);
  for (const outro of EXERCICIOS) if (outro.contaComo === exercicioId) ids.add(outro.id);
  return ids;
}

// Registros de carga do exercício: o id dele ou o da alternativa, um de cada
// vez (cada um tem carga própria). Vale o que tiver mais registros. O
// contaComo não entra aqui: é outro aparelho, com outra carga.
function registrosDeCarga(registros, exercicioId) {
  const comSerie = (id) => registros.filter((item) => item.exercicioId === id && item.series.length > 0);
  const doPrincipal = comSerie(exercicioId);
  const alternativa = buscarExercicio(exercicioId)?.alternativa;
  if (!alternativa) return doPrincipal;
  const daAlternativa = comSerie(alternativa);
  return daAlternativa.length > doPrincipal.length ? daAlternativa : doPrincipal;
}

// Exercícios da fase: os do ciclo ativo, já com a troca da Construção
// resolvida. Os dias a mais não entram.
export function exerciciosDaFase(ciclo) {
  const ids = new Set();
  for (const treino of ciclo?.treinos ?? []) {
    for (const item of treino.exercicios ?? []) ids.add(item.exercicioId);
  }
  return [...ids];
}

const nomeDoExercicio = (id) => buscarExercicio(id)?.nome ?? id;

// "Falta 1 dia" / "Faltam 3 dias".
const faltam = (quantidade, singular, pluralForma) =>
  `${quantidade === 1 ? 'Falta' : 'Faltam'} ${plural(quantidade, singular, pluralForma)}`;

// Mais da metade das séries abaixo do mínimo da faixa: a mesma regra de
// avaliarExercicio, em progressao.js.
function abaixoDaFaixa(registro) {
  if (registro.series.length === 0) return false;
  const minimo = registro.alvo?.min ?? 0;
  return registro.series.filter((serie) => (serie.reps ?? 0) < minimo).length > registro.series.length / 2;
}

// Carga baixada: 3 registros seguidos abaixo da faixa, com o 3º dentro da
// janela. Devolve a data do 3º, ou null.
function cargaBaixada(registros, desde) {
  for (let i = 2; i < registros.length; i += 1) {
    if (registros[i].data < desde) continue;
    if (abaixoDaFaixa(registros[i]) && abaixoDaFaixa(registros[i - 1]) && abaixoDaFaixa(registros[i - 2])) return registros[i].data;
  }
  return null;
}

// --- Constância da fase --------------------------------------------------------

function diasPorSemanaEm(estado, data, padrao) {
  const ciclo = [...(estado.ciclos ?? [])].reverse()
    .find((item) => item.inicio <= data && (!item.fim || item.fim >= data));
  return ciclo?.diasPorSemana ?? padrao;
}

// Uma semana da fase: planejados = dias por semana do ciclo daquela semana, e
// cada dia a mais feito conta nos dois lados (como em constancia()).
function semanaDaFase(estado, inicio, padraoDeDias) {
  const fim = somarDias(inicio, DIAS_DA_SEMANA - 1);
  const sessoes = sessoesEntre(estado, inicio, fim);
  const meta = diasPorSemanaEm(estado, inicio, padraoDeDias);
  const aMais = sessoes.filter((sessao) => sessao.extra).length;
  const doPlano = sessoes.filter((sessao) => !sessao.extra).length;
  return {
    inicio,
    fim,
    meta,
    planejados: meta + aMais,
    feitos: Math.min(doPlano, meta) + aMais,
    bateuAMeta: doPlano >= meta,
  };
}

// As 2 últimas semanas da fase. A semana em andamento entra no lugar da mais
// antiga quando a meta dela já foi batida.
function janelaDaConstancia(estado, inicio, data, padraoDeDias) {
  const dias = Math.max(0, diferencaDias(inicio, data));
  const completas = Math.floor(dias / DIAS_DA_SEMANA);
  const semanas = Array.from({ length: completas }, (_, i) => semanaDaFase(estado, somarDias(inicio, i * DIAS_DA_SEMANA), padraoDeDias));
  const andamento = semanaDaFase(estado, somarDias(inicio, completas * DIAS_DA_SEMANA), padraoDeDias);
  const janela = semanas.slice(-2);
  if (andamento.bateuAMeta) janela.push(andamento);
  const ultimas = janela.slice(-2);
  if (ultimas.length === 0) return [andamento];
  return ultimas;
}

// --- Os critérios --------------------------------------------------------------

function criterioDoTempo(dias, exigencia) {
  const semanas = Math.floor(dias / DIAS_DA_SEMANA);
  const ok = dias >= exigencia * DIAS_DA_SEMANA;
  return {
    id: 'tempo',
    nome: 'Tempo na fase',
    ok,
    texto: ok ? `${semanas} semanas feitas, o mínimo é ${exigencia}` : `Semana ${semanas + 1} de ${exigencia}`,
    falta: ok ? null : `${faltam(exigencia * DIAS_DA_SEMANA - dias, 'dia')} para o mínimo da fase.`,
    dica: null,
  };
}

// Um registro conta como prática do exercício quando é ele, um dos ids que
// contam por ele, ou quando o treino o tinha no plano e você fez outro no lugar
// ("base" guarda o exercício da linha do plano).
function contaNaPratica(item, id, aceitos) {
  return item.series.length > 0 && (aceitos.has(item.exercicioId) || item.base === id);
}

function criterioDaPratica(registros, exercicios, exigencia) {
  const vezes = exercicios.map((id) => {
    const aceitos = idsQueContam(id);
    const treinos = new Set(registros
      .filter((item) => contaNaPratica(item, id, aceitos))
      .map((item) => item.data));
    return { id, vezes: treinos.size };
  }).sort((a, b) => a.vezes - b.vezes);
  const pior = vezes[0] ?? null;
  const ok = Boolean(pior) && pior.vezes >= exigencia;
  return {
    id: 'pratica',
    nome: 'Prática',
    ok,
    texto: ok
      ? `Cada exercício feito ${exigencia} vezes ou mais`
      : `${nomeDoExercicio(pior?.id)}: ${pior?.vezes ?? 0} de ${exigencia}`,
    falta: ok ? null : `${faltam(exigencia - (pior?.vezes ?? 0), 'vez', 'vezes')} de ${nomeDoExercicio(pior?.id)}.`,
    dica: ok ? null : `O exercício que falta é ${nomeDoExercicio(pior?.id)}.`,
  };
}

// Adaptação: em 80% dos exercícios, nenhuma série abaixo do mínimo da faixa
// nas 2 últimas vezes, e nenhum encerrado pela dor.
function criterioDasCargasFirmes(registros, exercicios, fracao) {
  const firme = (lista) => {
    const ultimos = lista.slice(-2);
    if (ultimos.length < 2) return false;
    return ultimos.every((registro) => !registro.joelho
      && registro.series.every((serie) => (serie.reps ?? 0) >= (registro.alvo?.min ?? 0)));
  };
  const passaram = exercicios.filter((id) => firme(registrosDeCarga(registros, id)));
  const necessarios = Math.ceil(exercicios.length * fracao);
  const ok = passaram.length >= necessarios;
  return {
    id: 'cargas',
    nome: 'Cargas firmes',
    ok,
    texto: `${passaram.length} de ${exercicios.length} exercícios firmes, precisa de ${necessarios}`,
    falta: ok ? null : `${faltam(necessarios - passaram.length, 'exercício')} sem nenhuma série abaixo da faixa nas 2 últimas vezes.`,
    dica: ok ? null : 'Cargas paradas: rever sono, proteína e comida antes de mexer no treino.',
  };
}

// Construção: força estimada maior que no começo da fase em 2 de cada 3
// exercícios, e nenhum com carga baixada nas últimas 2 semanas.
function criterioDaForcaSubindo(registros, exercicios, fracao, desde) {
  const subiram = [];
  let baixou = null;
  for (const id of exercicios) {
    const lista = registrosDeCarga(registros, id);
    if (lista.length >= 2 && forcaEstimada(lista.at(-1)) > forcaEstimada(lista[0])) subiram.push(id);
    const quando = cargaBaixada(lista, desde);
    if (quando && (!baixou || quando > baixou.quando)) baixou = { id, quando };
  }
  const necessarios = Math.ceil(exercicios.length * fracao);
  const ok = subiram.length >= necessarios && !baixou;
  return {
    id: 'cargas',
    nome: 'Força subindo',
    ok,
    texto: baixou
      ? `Carga baixada em ${nomeDoExercicio(baixou.id)}, em ${dataCurta(baixou.quando)}`
      : `${subiram.length} de ${exercicios.length} exercícios subindo, precisa de ${necessarios}`,
    falta: ok
      ? null
      : baixou
        ? `${nomeDoExercicio(baixou.id)} teve a carga baixada nas últimas 2 semanas.`
        : `${faltam(necessarios - subiram.length, 'exercício')} com carga ou repetições maiores que no começo da fase.`,
    dica: ok ? null : 'Cargas paradas: rever sono, proteína e comida antes de mexer no treino.',
  };
}

function criterioDaDor(registros, desde, janela) {
  const comDor = registros.filter((item) => item.joelho && item.data >= desde);
  const ultima = comDor.at(-1) ?? null;
  const ok = !ultima;
  return {
    id: 'dor',
    nome: 'Dor articular',
    ok,
    texto: ok
      ? 'Nenhuma nas últimas 2 semanas'
      : `Marcada em ${dataCurta(ultima.data)} (${nomeDoExercicio(ultima.exercicioId)})`,
    falta: ok ? null : `Libera em ${dataCurta(somarDias(ultima.data, janela))} se não marcar de novo.`,
    dica: ok ? null : 'Se a dor volta, procure um fisioterapeuta ou ortopedista.',
  };
}

function criterioDaConstancia(semanas, minimo) {
  const feitos = semanas.reduce((total, semana) => total + semana.feitos, 0);
  const planejados = semanas.reduce((total, semana) => total + semana.planejados, 0) || 1;
  const porcentagem = Math.round((feitos / planejados) * 100);
  const ok = feitos / planejados >= minimo;
  return {
    id: 'constancia',
    nome: 'Constância',
    ok,
    texto: `${feitos} de ${planejados} treinos (${porcentagem}%) nas 2 últimas semanas`,
    falta: ok ? null : `O plano pede ${Math.round(minimo * 100)}% nas 2 últimas semanas.`,
    dica: ok ? null : 'Planeje menos dias por semana e cumpra todos.',
  };
}

// --- Prontidão -----------------------------------------------------------------

export function prontidao(estado, data = hojeISO()) {
  const ciclo = cicloDaProntidao(estado);
  const opcoes = regras.prontidao;
  const pausa = pausaLonga(estado, data);

  if (!ciclo?.fase) {
    return {
      ciclo: null,
      fase: null,
      proxima: 'adaptacao',
      retorno: false,
      pausa,
      semanasNaFase: 0,
      semanasMinimas: exigencias('adaptacao', false).semanas,
      inicioDaFase: null,
      criterios: [],
      cumpridos: 0,
      total: 0,
      pronto: false,
      travada: false,
      semanaLeve: null,
      primeiroCiclo: true,
    };
  }

  const fase = ciclo.fase;
  const retorno = Boolean(ciclo.retorno);
  const inicio = inicioDaFase(ciclo);
  const dias = Math.max(0, diferencaDias(inicio, data));
  const semanasNaFase = Math.floor(dias / DIAS_DA_SEMANA);
  const { semanas: semanasMinimas, pratica } = exigencias(fase, retorno);
  const registros = registrosEntre(estado, inicio, data);
  const exercicios = exerciciosDaFase(ciclo);
  const desdeAJanela = somarDias(data, -opcoes.janelaDaDor);

  const base = {
    ciclo,
    fase,
    retorno,
    pausa,
    inicioDaFase: inicio,
    diasNaFase: dias,
    semanasNaFase,
    semanasMinimas,
    primeiroCiclo: false,
  };

  // Semana leve: fecha com 7 dias, e a rodada nova começa pela Construção.
  if (fase === 'leve') {
    const ok = dias >= DIAS_DA_SEMANA;
    return {
      ...base,
      proxima: PROXIMA_FASE.leve,
      criterios: [{
        id: 'tempo',
        nome: 'Semana leve',
        ok,
        texto: ok ? 'A semana leve terminou' : `Termina em ${dataCurta(somarDias(inicio, DIAS_DA_SEMANA))}`,
        falta: ok ? null : `${faltam(DIAS_DA_SEMANA - dias, 'dia')}.`,
        dica: null,
      }],
      cumpridos: ok ? 1 : 0,
      total: 1,
      pronto: ok,
      travada: false,
      semanaLeve: null,
    };
  }

  // Consolidação: não tem passagem por prontidão. A semana leve entra por
  // cansaço depois de algumas semanas, ou ao completar o teto.
  if (fase === 'consolidacao') {
    const { aPartirDe, semprePor, exerciciosBaixando } = opcoes.semanaLeve;
    const baixando = exercicios.filter((id) => cargaBaixada(registrosDeCarga(registros, id), desdeAJanela)).length;
    const dor = registros.some((item) => item.joelho && item.data >= desdeAJanela);
    const cansaco = baixando >= exerciciosBaixando || dor;
    const hora = semanasNaFase >= semprePor || (semanasNaFase >= aPartirDe && cansaco);
    const motivo = !hora
      ? null
      : semanasNaFase >= semprePor && !cansaco
        ? `${semprePor} semanas completas na fase`
        : dor
          ? 'dor articular nas últimas 2 semanas'
          : `${baixando} exercícios com a carga baixada nas últimas 2 semanas`;
    return {
      ...base,
      proxima: PROXIMA_FASE.consolidacao,
      criterios: [],
      cumpridos: 0,
      total: 0,
      pronto: hora,
      travada: false,
      semanaLeve: {
        hora,
        motivo,
        espera: `A semana leve entra quando aparecer cansaço, ou ao completar ${semprePor} semanas`,
      },
    };
  }

  const criterios = [
    criterioDoTempo(dias, semanasMinimas),
    criterioDaPratica(registros, exercicios, pratica),
    fase === 'adaptacao'
      ? criterioDasCargasFirmes(registros, exercicios, opcoes.cargasFirmes)
      : criterioDaForcaSubindo(registros, exercicios, opcoes.forcaSubindo, desdeAJanela),
    criterioDaDor(registros, desdeAJanela, opcoes.janelaDaDor),
    criterioDaConstancia(janelaDaConstancia(estado, inicio, data, ciclo.diasPorSemana), opcoes.constanciaMinima),
  ];
  const cumpridos = criterios.filter((criterio) => criterio.ok).length;
  const pronto = cumpridos === criterios.length;

  return {
    ...base,
    proxima: PROXIMA_FASE[fase],
    criterios,
    cumpridos,
    total: criterios.length,
    pronto,
    travada: !pronto && dias >= (semanasMinimas + opcoes.folgaParaTravar) * DIAS_DA_SEMANA,
    semanaLeve: null,
  };
}

export { FASES, buscarFase };
