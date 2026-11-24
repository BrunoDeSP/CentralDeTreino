import { plano } from '../planos/index.js';

// Fases, treinos e cardio do plano do perfil ativo.
//
// Cada plano tem os seus, em js/planos/<perfil>/modelos.js. Esta fachada
// existe para o motor e as telas continuarem importando de um lugar só. Como
// o perfil só muda com o recarregamento da página, constantes simples bastam.

const { modelos } = plano;

export const FASES = modelos.FASES;
export const PROXIMA_FASE = modelos.PROXIMA_FASE;
export const OPCOES = modelos.OPCOES;
export const DIAS_A_MAIS = modelos.DIAS_A_MAIS;
export const MAXIMO_DE_TREINOS_NA_SEMANA = modelos.MAXIMO_DE_TREINOS_NA_SEMANA;
export const GRUPOS_A_MAIS = modelos.GRUPOS_A_MAIS;
export const DIAS_DE_CARDIO = modelos.DIAS_DE_CARDIO;
export const DESCANSO = modelos.DESCANSO;

export const buscarFase = modelos.buscarFase;
export const buscarModelo = modelos.buscarModelo;
export const linhasDoTreino = modelos.linhasDoTreino;
export const focoDoTreino = modelos.focoDoTreino;
export const nomeDoModelo = modelos.nomeDoModelo;
