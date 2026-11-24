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
