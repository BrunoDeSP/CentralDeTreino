import { plano } from '../planos/index.js';

// Banco de exercícios do perfil ativo.
//
// Cada plano tem o seu, em js/planos/<perfil>/exercicios.js: os mesmos ids
// aparecem nos dois com dica, alternativa, status e incremento diferentes.
// Esta fachada existe para as telas e o armazenamento continuarem importando
// de um lugar só. Como o perfil só muda com o recarregamento da página,
// constantes simples bastam.

export const EXERCICIOS = plano.exercicios.EXERCICIOS;
export const buscarExercicio = plano.exercicios.buscarExercicio;
export const ehDePerna = plano.exercicios.ehDePerna;
