import { montarTreinos, montarExtra } from './gerador.js';
import { prontidao, inicioDaFase, pausaLonga } from './prontidao.js';
import { CONFIG } from '../config.js';
import { FASES, OPCOES, DIAS_A_MAIS, GRUPOS_A_MAIS, DESCANSO, MAXIMO_DE_TREINOS_NA_SEMANA, buscarFase } from '../dados/modelos.js';
import { regras } from '../planos/index.js';
import { hojeISO, somarDias, diferencaDias, dataCurta } from '../util/datas.js';

// Regras do ciclo de treino.
//
// Um ciclo mantém os mesmos exercícios do começo ao fim e vale enquanto os
// dias por semana não mudarem. Quem decide quando a fase acaba é a prontidão
// (prontidao.js), e não um número de semanas escolhido: a fase pode atravessar
// mais de um ciclo, por isso ela tem o próprio início (ciclo.inicioDaFase).
// Os treinos funcionam como uma fila: o próximo é sempre o seguinte ao último
// que ela concluiu, sem ficar preso a um dia da semana. As semanas contam a
// partir do dia em que o ciclo começou (semana 1 = 7 primeiros dias).
//
// Dias a mais: quando ela já fez os treinos da semana, o botão "Adicionar
// treino" acrescenta o próximo de uma ordem fixa (DIAS_A_MAIS, em
// modelos.js). O treino adicionado fica em ciclo.extras, vale só para aquela
// semana do ciclo, não mexe na fila e conta na constância como planejado e
// feito. Se ela adicionar e não fizer, ele some quando a semana vira.

export function novoId(prefixo) {
  return `${prefixo}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

export function cicloAtivo(estado) {
  return estado.ciclos.find((ciclo) => ciclo.id === estado.cicloAtivoId) ?? null;
}

export function ciclosEncerrados(estado) {
  return estado.ciclos.filter((ciclo) => ciclo.status === 'encerrado');
}

export function criarCiclo(estado, { diasPorSemana, fase = 'construcao', retorno = false, local = CONFIG.localPadrao, inicio = hojeISO() }) {
  const anterior = ultimoCiclo(estado);
  const daFase = herdarAFase(estado, anterior, fase, inicio, retorno);
  // Mudança definitiva de dias = encerra o ciclo atual e começa outro.
  if (cicloAtivo(estado)) encerrarCiclo(estado, inicio);

  const ciclo = {
    id: novoId('ciclo'),
    status: 'ativo',
    inicio,
    fim: null,
    diasPorSemana,
    fase,
    inicioDaFase: daFase.inicioDaFase,
    ...(daFase.retorno ? { retorno: true } : {}),
    local,
    treinos: montarTreinos({ diasPorSemana, fase }),
    proximo: 0, // posição do próximo treino na fila
    sessoes: [], // treinos concluídos: { id, treinoId, data, proximoAntes, extra? }
    extras: [], // dias a mais: treinos com extra: { semana, posicao, grupo, origem }
  };

  estado.ciclos.push(ciclo);
  estado.cicloAtivoId = ciclo.id;
  return ciclo;
}

export function encerrarCiclo(estado, data = hojeISO()) {
  const ciclo = cicloAtivo(estado);
  if (!ciclo) return null;
  ciclo.status = 'encerrado';
  ciclo.fim = data;
  estado.cicloAtivoId = null;
  return ciclo;
}

export function buscarTreino(ciclo, treinoId) {
  return ciclo.treinos.find((treino) => treino.id === treinoId) ?? treinoAdicionado(ciclo, treinoId);
}

export function treinoAdicionado(ciclo, treinoId) {
  return (ciclo.extras ?? []).find((treino) => treino.id === treinoId) ?? null;
}

// Letra da anilha e nome do treino. Os dias a mais têm id próprio, por isso a
// tela usa estes campos. Ciclos antigos não têm letra nem nome: vale o id.
export function letraDoTreino(treino, treinoId = treino?.id) {
  return treino?.letra ?? treinoId;
}

export function nomeDoTreino(treino, treinoId = treino?.id) {
  return treino?.nome ?? `Treino ${treinoId}`;
}

// Letra e nome de um treino do histórico. Quando o plano muda e os treinos do
// ciclo são remontados, a sessão guarda o nome que o treino tinha no dia
// (sessao.letra e sessao.nome): o que foi feito não muda de nome depois.
export function rotuloDoFeito(ciclo, sessao) {
  const treino = buscarTreino(ciclo, sessao.treinoId);
  return {
    letra: sessao.letra ?? letraDoTreino(treino, sessao.treinoId),
    nome: sessao.nome ?? nomeDoTreino(treino, sessao.treinoId),
  };
}

export function proximoTreino(ciclo) {
  return ciclo.treinos[ciclo.proximo % ciclo.treinos.length];
}

// Ordem do rodízio, escolhida a dedo na tela Ciclo.
//
// A ordem da lista é a ordem em que os treinos se repetem. O "próximo" segue
// o treino, não a posição: mudar de lugar um cartão nunca troca, sem avisar,
// qual treino vem agora. Para isso existe definirProximo().
export function reordenarTreinos(ciclo, ordemDeIds) {
  const atual = proximoTreino(ciclo);
  const novos = ordemDeIds
    .map((id) => ciclo.treinos.find((treino) => treino.id === id))
    .filter(Boolean);
  if (novos.length !== ciclo.treinos.length) return false;
  ciclo.treinos = novos;
  ciclo.proximo = Math.max(0, ciclo.treinos.findIndex((treino) => treino.id === atual?.id));
  return true;
}

// "Fazer a seguir": põe este treino na frente da fila, sem mexer na ordem do
// rodízio. Depois dele, a fila segue a ordem da lista.
export function definirProximo(ciclo, treinoId) {
  const posicao = ciclo.treinos.findIndex((treino) => treino.id === treinoId);
  if (posicao === -1) return false;
  ciclo.proximo = posicao;
  return true;
}

// Registra um treino feito. Se ela fizer um treino fora da ordem, a fila
// continua a partir dele. Um dia a mais não mexe na fila.
//
// A sessão guarda a letra e o nome do treino como ele era no dia: assim o
// histórico não muda de nome quando o plano muda e o ciclo é atualizado.
export function concluirTreino(ciclo, treinoId, data = hojeISO()) {
  const adicionado = treinoAdicionado(ciclo, treinoId);
  const posicao = ciclo.treinos.findIndex((treino) => treino.id === treinoId);
  if (!adicionado && posicao === -1) throw new Error(`O ${treinoId} não faz parte deste ciclo.`);

  const treino = adicionado ?? ciclo.treinos[posicao];
  const sessao = {
    id: novoId('sessao'),
    treinoId,
    data,
    letra: letraDoTreino(treino, treinoId),
    nome: nomeDoTreino(treino, treinoId),
    proximoAntes: ciclo.proximo,
    ...(adicionado ? { extra: true } : {}),
  };
  ciclo.sessoes.push(sessao);
  if (!adicionado) ciclo.proximo = (posicao + 1) % ciclo.treinos.length;
  return sessao;
}

export function desfazerSessao(ciclo, sessaoId) {
  const posicao = ciclo.sessoes.findIndex((sessao) => sessao.id === sessaoId);
  if (posicao === -1) return false;
  const [sessao] = ciclo.sessoes.splice(posicao, 1);
  // Só devolve a fila se era a sessão mais recente.
  if (posicao === ciclo.sessoes.length) ciclo.proximo = sessao.proximoAntes;
  return true;
}

export function semanaDoCiclo(ciclo, data = hojeISO()) {
  const dias = Math.max(0, diferencaDias(ciclo.inicio, data));
  const numero = Math.floor(dias / 7) + 1;
  const inicio = somarDias(ciclo.inicio, (numero - 1) * 7);
  return { numero, inicio, fim: somarDias(inicio, 6) };
}

// Um ciclo novo na mesma fase do anterior continua a mesma fase: herda o
// início dela e a marca de retorno. É o que cobre a mudança de dias por
// semana e o ciclo encerrado e recomeçado. Depois de uma pausa longa, a fase
// começa de novo.
function herdarAFase(estado, anterior, fase, inicio, retorno) {
  if (anterior?.fase === fase && !pausaLonga(estado, inicio)) {
    return { inicioDaFase: inicioDaFase(anterior) ?? inicio, retorno: Boolean(anterior.retorno) };
  }
  return { inicioDaFase: inicio, retorno };
}

// Como está a semana atual do ciclo:
// - completa: ela já fez os treinos da semana (os dias a mais não contam aqui);
// - pendente: dia a mais que ela adicionou e ainda não fez;
// - podeAdicionar / proximoAdicional: o que o botão "Adicionar treino" traz;
// - cheia: chegou ao 6º treino ou ao fim da ordem; o 7º dia é descanso.
export function resumoDaSemana(ciclo, data = hojeISO()) {
  const semana = semanaDoCiclo(ciclo, data);
  const feitas = ciclo.sessoes.filter((sessao) => sessao.data >= semana.inicio && sessao.data <= semana.fim);
  const meta = ciclo.diasPorSemana;
  const doPlano = feitas.filter((sessao) => !sessao.extra).length;
  const feitosIds = new Set(feitas.map((sessao) => sessao.treinoId));
  // Só os dias a mais do plano entram nesta conta: um treino registrado à
  // mão não consome a ordem dos dias a mais nem fica pendente.
  const adicionados = (ciclo.extras ?? []).filter((treino) => treino.extra?.semana === semana.numero && !treino.extra?.livre);
  const pendente = adicionados.find((treino) => !feitosIds.has(treino.id)) ?? null;
  const completa = doPlano >= meta;
  const cheia = feitas.length >= MAXIMO_DE_TREINOS_NA_SEMANA || adicionados.length >= (DIAS_A_MAIS[meta] ?? []).length;
  const podeAdicionar = completa && !pendente && !cheia;

  return {
    semana,
    meta,
    feitos: feitas.length,
    doPlano,
    alemDaMeta: Math.max(0, feitas.length - meta),
    adicionados,
    pendente,
    completa,
    cheia,
    podeAdicionar,
    proximoAdicional: podeAdicionar ? proximoAdicional(ciclo, semana.numero, adicionados) : null,
  };
}

// O próximo treino da ordem dos dias a mais, já montado.
function proximoAdicional(ciclo, semana, adicionados) {
  const posicao = adicionados.length;
  const item = (DIAS_A_MAIS[ciclo.diasPorSemana] ?? [])[posicao];
  if (!item) return null;
  const feitos = new Set(ciclo.sessoes.map((sessao) => sessao.treinoId));
  const vezesDoGrupo = (ciclo.extras ?? []).filter((treino) => treino.extra?.grupo === item.grupo && feitos.has(treino.id)).length;
  const intervaladoLivre = !OPCOES[ciclo.diasPorSemana]?.intervalado
    && !adicionados.some((treino) => treino.cardio?.intervalado);
  return montarExtra({
    id: novoId('extra'),
    diasPorSemana: ciclo.diasPorSemana,
    fase: ciclo.fase ?? 'construcao',
    posicao,
    semana,
    vezesDoGrupo,
    intervaladoLivre,
  });
}

// Botão "Adicionar treino": põe o próximo da ordem na semana atual.
export function adicionarTreino(ciclo, data = hojeISO()) {
  const { podeAdicionar, proximoAdicional: treino } = resumoDaSemana(ciclo, data);
  if (!podeAdicionar || !treino) throw new Error('Não dá para adicionar treino nesta semana.');
  ciclo.extras ??= [];
  ciclo.extras.push(treino);
  return treino;
}

// --- Treino feito fora do app --------------------------------------------------

// Um treino que aconteceu fora do app (com outra pessoa, em outra academia).
// Ele entra como dia a mais: não mexe em qual treino vem agora e conta como
// dia treinado, planejado e feito. Vive em ciclo.extras, como os outros dias
// a mais, só que marcado com `livre` — por isso não consome a ordem dos dias
// a mais do plano.
//
// Com exercícios, ele vira um treino normal na tela: cartões com séries,
// carga e repetições. Sem exercícios, é só o registro do dia.
export const LETRA_DO_TREINO_LIVRE = 'L';

export function criarTreinoLivre(ciclo, { nome, foco, letra = LETRA_DO_TREINO_LIVRE, exercicios = [], origem = null, cardio = null }, data = hojeISO()) {
  limparTreinosLivresSoltos(ciclo);
  const treino = {
    id: novoId('livre'),
    letra,
    nome,
    foco,
    modelo: origem,
    tipo: exercicios.length ? 'musculacao' : 'cardio',
    formato: 'series',
    voltas: null,
    descanso: DESCANSO,
    aquecimento: null,
    cardio,
    exercicios,
    extra: { semana: semanaDoCiclo(ciclo, data).numero, posicao: null, grupo: null, origem, livre: true },
  };
  ciclo.extras ??= [];
  ciclo.extras.push(treino);
  return treino;
}

// Cópia de um treino do ciclo, para registrar que você fez justamente ele
// fora do app. Mantém a letra e os exercícios do original.
export function copiarTreinoDoCiclo(ciclo, treinoId, data = hojeISO()) {
  const base = ciclo.treinos.find((treino) => treino.id === treinoId);
  if (!base) return null;
  return criarTreinoLivre(ciclo, {
    nome: base.nome,
    foco: base.foco,
    letra: base.letra ?? base.id,
    exercicios: base.exercicios.map((item) => ({ ...item, alvo: { ...item.alvo } })),
    origem: base.modelo ?? null,
    cardio: base.cardio ? { ...base.cardio } : null,
  }, data);
}

// "Só treinei": registra o dia, sem exercício nenhum.
export function registrarDiaTreinado(ciclo, { nome = 'Treino fora do app', foco = 'Registrado sem exercícios' } = {}, data = hojeISO()) {
  const treino = criarTreinoLivre(ciclo, { nome, foco }, data);
  return { treino, sessao: concluirTreino(ciclo, treino.id, data) };
}

// Treino registrado à mão que ficou sem nenhuma sessão (o registro foi
// cancelado no meio): sai da lista, para não aparecer no histórico vazio.
export function limparTreinosLivresSoltos(ciclo) {
  if (!ciclo?.extras?.length) return;
  const comSessao = new Set(ciclo.sessoes.map((sessao) => sessao.treinoId));
  ciclo.extras = ciclo.extras.filter((treino) => !treino.extra?.livre || comSessao.has(treino.id));
}

// "Desfazer" logo depois de adicionar. Só tira o dia se ele ainda não foi feito.
export function removerTreinoAdicionado(ciclo, treinoId) {
  if (!treinoAdicionado(ciclo, treinoId)) return false;
  if (ciclo.sessoes.some((sessao) => sessao.treinoId === treinoId)) return false;
  ciclo.extras = ciclo.extras.filter((treino) => treino.id !== treinoId);
  return true;
}

// --- O plano mudou depois que o ciclo começou ----------------------------------

// Os treinos do ciclo são montados uma vez, quando o ciclo começa, e ficam
// salvos nele: é isso que mantém o mesmo treino do começo ao fim. Quando o
// plano muda (um treino novo, outro exercício numa linha, outra faixa), o
// ciclo em andamento continua com os treinos de antes, e a mudança só
// apareceria no próximo ciclo. As funções abaixo mostram essa diferença na
// tela Ciclo e no Início e deixam atualizar o ciclo em andamento, sem mexer
// no histórico, nas cargas, na fase nem na fila.

// Os treinos que o plano de hoje montaria para este ciclo.
export function treinosDoPlano(ciclo) {
  if (!ciclo?.fase || !ciclo?.diasPorSemana || !OPCOES[ciclo.diasPorSemana]) return null;
  return montarTreinos({ diasPorSemana: ciclo.diasPorSemana, fase: ciclo.fase });
}

// Os treinos do ciclo que ficaram diferentes do plano de hoje, comparados um a
// um pelo id (a letra da anilha). A ordem não entra na conta: o rodízio é
// arrastável, e arrastar não deixa o ciclo para trás.
export function treinosForaDoPlano(ciclo) {
  const doPlano = treinosDoPlano(ciclo);
  if (!doPlano) return [];
  return doPlano.filter((doPlanoDeHoje) => {
    const noCiclo = (ciclo.treinos ?? []).find((treino) => treino.id === doPlanoDeHoje.id);
    return !noCiclo || JSON.stringify(noCiclo) !== JSON.stringify(doPlanoDeHoje);
  });
}

// Remonta os treinos do ciclo com o plano de hoje. Os ids e as letras não
// mudam, porque a sequência tem o mesmo tamanho; a ordem escolhida no arrasto
// é mantida, e "proximo", "sessoes" e "extras" continuam onde estão. Antes de
// trocar, cada sessão guarda o nome que o treino tinha no dia, para o
// histórico não mudar de nome junto. Um dia a mais já feito não é remontado:
// o que ele registrou está na sessão. O treino em andamento termina como
// começou, porque a sessão tem a própria cópia dos exercícios.
export function atualizarTreinosDoCiclo(ciclo) {
  const doPlano = treinosDoPlano(ciclo);
  if (!doPlano) return false;

  const feitos = new Set((ciclo.sessoes ?? []).map((sessao) => sessao.treinoId));
  const antigos = new Map([...(ciclo.treinos ?? []), ...(ciclo.extras ?? [])].map((treino) => [treino.id, treino]));
  for (const sessao of ciclo.sessoes ?? []) {
    const treino = antigos.get(sessao.treinoId);
    if (!treino) continue;
    sessao.letra ??= letraDoTreino(treino, sessao.treinoId);
    sessao.nome ??= nomeDoTreino(treino, sessao.treinoId);
  }

  const atual = (ciclo.treinos ?? [])[ciclo.proximo] ?? null;
  const porId = new Map(doPlano.map((treino) => [treino.id, treino]));
  const naOrdemDoCiclo = (ciclo.treinos ?? []).map((treino) => porId.get(treino.id)).filter(Boolean);
  const naOrdem = new Set(naOrdemDoCiclo);
  ciclo.treinos = [...naOrdemDoCiclo, ...doPlano.filter((treino) => !naOrdem.has(treino))];
  ciclo.proximo = Math.max(0, ciclo.treinos.findIndex((treino) => treino.id === atual?.id));
  ciclo.extras = (ciclo.extras ?? []).map((treino) => (feitos.has(treino.id) ? treino : remontarExtra(ciclo, treino) ?? treino));
  return true;
}

// Um dia a mais ainda não feito, montado de novo com o plano de hoje.
function remontarExtra(ciclo, treino) {
  const { semana, posicao, grupo, origem } = treino.extra ?? {};
  if (!Number.isFinite(posicao)) return null; // treino registrado à mão: não vem do plano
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

// --- Fases e constância --------------------------------------------------------

// Treinos feitos ÷ planejados, contando só as semanas que já passaram. Cada
// dia a mais feito conta nos dois: uma semana de 3 dias com 1 a mais dá 4 de 4.
export function constancia(ciclo, data = hojeISO()) {
  const ate = ciclo.fim ?? data;
  const semanas = Math.max(1, semanaDoCiclo(ciclo, ate).numero);
  const doPlano = ciclo.diasPorSemana * semanas;
  const aMais = ciclo.sessoes.filter((sessao) => sessao.extra && (treinoAdicionado(ciclo, sessao.treinoId)?.extra?.semana ?? 0) <= semanas).length;
  const dosTreinos = ciclo.sessoes.filter((sessao) => !sessao.extra).length;
  const planejados = doPlano + aMais;
  const feitos = Math.min(dosTreinos, doPlano) + aMais;
  return { feitos, planejados, porcentagem: Math.round((feitos / planejados) * 100) };
}

function ultimoCiclo(estado) {
  return cicloAtivo(estado) ?? [...estado.ciclos].reverse().find((ciclo) => ciclo.status === 'encerrado') ?? null;
}

// Sugestão da tela de novo ciclo: a fase que a prontidão indica.
//
// A pessoa pode escolher outra, inclusive avançar sem estar pronta — a tela só
// mostra um aviso. Devolve também o estado da prontidão, para a tela listar os
// critérios sem recalcular.
export function sugerirProximoCiclo(estado, data = hojeISO()) {
  const fase = prontidao(estado, data);
  const anterior = ultimoCiclo(estado);
  const lembretes = [];
  const nome = (id) => buscarFase(id).nome;
  const sugestao = (id, motivo, extras = {}) => ({
    fase: id,
    motivo,
    lembretes,
    dias: anterior?.diasPorSemana ?? null,
    retorno: false,
    prontidao: fase,
    ...extras,
  });

  if (fase.primeiroCiclo) {
    return sugestao('adaptacao', `Primeiro ciclo do plano: começa pela ${nome('adaptacao')}.`);
  }
  if (fase.pausa) {
    const minimo = regras.prontidao.retorno.semanasMinimas;
    return sugestao('adaptacao', `${fase.pausa.dias} dias sem treinar: o plano sugere voltar pela ${nome('adaptacao')}, com mínimo de ${minimo} semanas.`, { retorno: true });
  }
  if (fase.fase === 'leve') {
    if (!fase.pronto) {
      return sugestao('leve', `A ${nome('leve').toLowerCase()} termina em ${dataCurta(somarDias(fase.inicioDaFase, 7))}.`);
    }
    lembretes.push(...regras.lembretesDoProximoCiclo(anterior, 'construcao'));
    return sugestao('construcao', `A ${nome('leve').toLowerCase()} terminou: hora da nova rodada pela ${nome('construcao')}.`);
  }
  if (fase.fase === 'consolidacao') {
    if (!fase.semanaLeve.hora) return sugestao('consolidacao', `${fase.semanaLeve.espera}.`);
    lembretes.push(...regras.lembretesDoProximoCiclo(anterior, 'leve'));
    return sugestao('leve', `Hora da ${nome('leve').toLowerCase()}: ${fase.semanaLeve.motivo}.`);
  }
  if (!fase.pronto) {
    const faltam = fase.total - fase.cumpridos;
    return sugestao(fase.fase, `${faltam === 1 ? 'Ainda falta 1 critério' : `Ainda faltam ${faltam} critérios`}: continua na ${nome(fase.fase)}.`);
  }
  const proxima = fase.proxima;
  lembretes.push(...regras.lembretesDoProximoCiclo(anterior, proxima));
  return sugestao(proxima, `Pronto: os ${fase.total} critérios da ${nome(fase.fase)} foram cumpridos.`);
}

export { FASES };
