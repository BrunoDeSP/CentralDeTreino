import { plano } from '../planos/index.js';

// Regiões do corpo e tipos de cardio do plano do perfil ativo.
//
// Cada plano tem os seus, em js/planos/<perfil>/regioes.js: os aparelhos
// liberados, o passo a passo de cada um e o intervalado mudam de um para o
// outro. Esta fachada existe para as telas e o motor continuarem importando
// de um lugar só. Como o perfil só muda com o recarregamento da página,
// constantes simples bastam.

const { regioes } = plano;

export const REGIOES = regioes.REGIOES;
export const TIPOS_DE_CARDIO = regioes.TIPOS_DE_CARDIO;
export const MINUTOS_DE_CARDIO = regioes.MINUTOS_DE_CARDIO;
export const NIVEL_DE_CARDIO = regioes.NIVEL_DE_CARDIO;
export const INTERVALADO = regioes.INTERVALADO;
export const SINAIS_PARA_PARAR = regioes.SINAIS_PARA_PARAR;

export const regiaoDoPadrao = regioes.regiaoDoPadrao;
export const regiaoDoExercicio = regioes.regiaoDoExercicio;
export const buscarCardio = regioes.buscarCardio;
export const tiposDeCardio = regioes.tiposDeCardio;
