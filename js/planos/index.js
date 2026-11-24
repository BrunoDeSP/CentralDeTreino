import { perfilAtual, PERFIS } from '../perfil.js';

import * as exerciciosDoEmagrecimento from './emagrecimento/exercicios.js';
import * as modelosDoEmagrecimento from './emagrecimento/modelos.js';
import * as regioesDoEmagrecimento from './emagrecimento/regioes.js';
import { regras as regrasDoEmagrecimento } from './emagrecimento/regras.js';

import * as exerciciosDaHipertrofia from './hipertrofia/exercicios.js';
import * as modelosDaHipertrofia from './hipertrofia/modelos.js';
import * as regioesDaHipertrofia from './hipertrofia/regioes.js';
import { regras as regrasDaHipertrofia } from './hipertrofia/regras.js';

// O plano de cada perfil.
//
// Cada plano traz o próprio banco de exercícios, os próprios treinos e tipos
// de cardio e as próprias regras (js/planos/<perfil>/regras.js). O motor
// (js/treino/) é o mesmo para os dois e lê tudo daqui, pelas fachadas de
// js/dados/.
//
// Os dois planos são carregados juntos, porque no navegador não dá para
// escolher o que importar. São só tabelas: o custo é desprezível, e isso
// deixa a sugestão de perfil (que compara os dois bancos) possível.

export const PLANOS = {
  emagrecimento: { id: 'emagrecimento', nome: PERFIS.emagrecimento.nome, exercicios: exerciciosDoEmagrecimento, modelos: modelosDoEmagrecimento, regioes: regioesDoEmagrecimento, regras: regrasDoEmagrecimento },
  hipertrofia: { id: 'hipertrofia', nome: PERFIS.hipertrofia.nome, exercicios: exerciciosDaHipertrofia, modelos: modelosDaHipertrofia, regioes: regioesDaHipertrofia, regras: regrasDaHipertrofia },
};

// Plano do perfil ativo. Sem perfil escolhido, o app só mostra a tela de
// escolha do plano e não chega a usar nenhum, mas os módulos precisam de um
// para carregar: vale o primeiro da lista.
export const plano = PLANOS[perfilAtual()] ?? PLANOS.emagrecimento;

export const regras = plano.regras;

// Sugere de qual plano são os dados de antes dos perfis, para o celular não
// acabar no plano errado.
//
// Conta os exercícios do histórico e das cargas que só existem como 'liberado'
// no banco de um dos planos (ex.: agachamento-banco e cadeira-abdutora são do
// emagrecimento; agachamento-goblet e leg-press, da hipertrofia). Devolve null
// quando não há dados ou quando os dois lados empatam: aí a escolha é livre.
const soDesteplano = montarDono();

function montarDono() {
  const liberados = (id) => new Set(PLANOS[id].exercicios.EXERCICIOS.filter((item) => item.status === 'liberado').map((item) => item.id));
  const doEmagrecimento = liberados('emagrecimento');
  const daHipertrofia = liberados('hipertrofia');
  const dono = new Map();
  for (const id of doEmagrecimento) if (!daHipertrofia.has(id)) dono.set(id, 'emagrecimento');
  for (const id of daHipertrofia) if (!doEmagrecimento.has(id)) dono.set(id, 'hipertrofia');
  return dono;
}

function idsDoEstado(estado) {
  const dasSessoes = (estado?.ciclos ?? []).flatMap((ciclo) =>
    (ciclo.sessoes ?? []).flatMap((sessao) => (sessao.series ?? []).map((item) => item.exercicioId)));
  return [...Object.keys(estado?.progressao ?? {}), ...dasSessoes];
}

export function perfilPeloHistorico(estado) {
  const placar = { emagrecimento: 0, hipertrofia: 0 };
  for (const id of idsDoEstado(estado)) {
    const dono = soDesteplano.get(id);
    if (dono) placar[dono] += 1;
  }
  if (placar.emagrecimento === placar.hipertrofia) return null;
  return placar.emagrecimento > placar.hipertrofia ? 'emagrecimento' : 'hipertrofia';
}
