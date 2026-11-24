import { chaveDoEstado } from '../perfil.js';

// Guarda tudo no navegador do celular (localStorage).
//
// A interface é assíncrona de propósito: o adaptador do Google Planilhas vai
// ter as mesmas três funções, e o resto do app não precisa mudar.
//
// Cada perfil tem a sua chave, então os dados dos dois não se misturam neste
// celular. O perfil só muda com o recarregamento da página, por isso a chave
// pode ser calculada uma vez.

const CHAVE = chaveDoEstado();

export const armazenamentoLocal = {
  async carregar() {
    try {
      const salvo = localStorage.getItem(CHAVE);
      return salvo ? JSON.parse(salvo) : null;
    } catch (erro) {
      console.error('Não foi possível ler os dados salvos.', erro);
      return null;
    }
  },

  async salvar(estado) {
    try {
      localStorage.setItem(CHAVE, JSON.stringify(estado));
      return true;
    } catch (erro) {
      console.error('Não foi possível salvar os dados.', erro);
      return false;
    }
  },

  async apagar() {
    try {
      localStorage.removeItem(CHAVE);
      return true;
    } catch (erro) {
      console.error('Não foi possível apagar os dados.', erro);
      return false;
    }
  },
};
