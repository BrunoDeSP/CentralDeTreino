import { perfilAtual, PERFIS } from '../perfil.js';

import * as exerciciosDaTalita from './talita/exercicios.js';
import * as modelosDaTalita from './talita/modelos.js';
import * as regioesDaTalita from './talita/regioes.js';
import { regras as regrasDaTalita } from './talita/regras.js';

import * as exerciciosDoBruno from './bruno/exercicios.js';
import * as modelosDoBruno from './bruno/modelos.js';
import * as regioesDoBruno from './bruno/regioes.js';
import { regras as regrasDoBruno } from './bruno/regras.js';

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
  talita: { id: 'talita', nome: PERFIS.talita.nome, exercicios: exerciciosDaTalita, modelos: modelosDaTalita, regioes: regioesDaTalita, regras: regrasDaTalita },
  bruno: { id: 'bruno', nome: PERFIS.bruno.nome, exercicios: exerciciosDoBruno, modelos: modelosDoBruno, regioes: regioesDoBruno, regras: regrasDoBruno },
};

// Plano do perfil ativo. Sem perfil escolhido, o app só mostra a tela "Quem
// está treinando?" e não chega a usar o plano, mas os módulos precisam de um
// para carregar: vale o primeiro da lista.
export const plano = PLANOS[perfilAtual()] ?? PLANOS.talita;

export const regras = plano.regras;

// Sugere de quem são os dados de antes dos perfis, para o celular não acabar
// com o perfil errado.
//
// Conta os exercícios do histórico e das cargas que só existem como 'liberado'
// no banco de um dos planos (ex.: agachamento-banco e cadeira-abdutora são da
// Talita; agachamento-goblet e leg-press, do Bruno). Devolve null quando não
// há dados ou quando os dois lados empatam: aí a pessoa escolhe sem palpite.
const soDesteplano = montarDono();

function montarDono() {
  const liberados = (id) => new Set(PLANOS[id].exercicios.EXERCICIOS.filter((item) => item.status === 'liberado').map((item) => item.id));
  const daTalita = liberados('talita');
  const doBruno = liberados('bruno');
  const dono = new Map();
  for (const id of daTalita) if (!doBruno.has(id)) dono.set(id, 'talita');
  for (const id of doBruno) if (!daTalita.has(id)) dono.set(id, 'bruno');
  return dono;
}

function idsDoEstado(estado) {
  const dasSessoes = (estado?.ciclos ?? []).flatMap((ciclo) =>
    (ciclo.sessoes ?? []).flatMap((sessao) => (sessao.series ?? []).map((item) => item.exercicioId)));
  return [...Object.keys(estado?.progressao ?? {}), ...dasSessoes];
}

export function perfilPeloHistorico(estado) {
  const placar = { talita: 0, bruno: 0 };
  for (const id of idsDoEstado(estado)) {
    const dono = soDesteplano.get(id);
    if (dono) placar[dono] += 1;
  }
  if (placar.talita === placar.bruno) return null;
  return placar.talita > placar.bruno ? 'talita' : 'bruno';
}
