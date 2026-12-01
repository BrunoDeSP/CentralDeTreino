// O plano de emagrecimento dentro do app: fases, treinos por dias da semana e cardio.
// Fonte: o PDF "Treino para emagrecimento".
//
// As tabelas abaixo trazem as séries da Construção. O gerador ajusta para a
// fase (Adaptação: 2 séries; Consolidação: +1 nos dois primeiros compostos;
// semana leve: metade) e tira o que não entra com 5 ou 6 dias.
//
// A fase não tem duração fixa: ela acaba por prontidão (js/treino/prontidao.js),
// com os tempos mínimos e os critérios em regras.js.
//
// Só máquinas, smith e polia. No Cardio + core, o dead bug entra no lugar do
// Pallof press, porque esse dia já tem prancha.

export const FASES = [
  { id: 'adaptacao', nome: 'Adaptação', sobrando: 3, foco: 'Técnica e hábito', resumo: '2 séries por exercício, 3 repetições sobrando' },
  { id: 'construcao', nome: 'Construção', sobrando: 2, foco: 'Subir as cargas', resumo: 'Séries do plano, 2 repetições sobrando' },
  { id: 'consolidacao', nome: 'Consolidação', sobrando: 2, foco: 'Volume e intensidade', resumo: 'Uma série a mais nos dois primeiros compostos' },
  { id: 'leve', nome: 'Semana leve', sobrando: 2, foco: 'Respiro antes da próxima rodada', resumo: 'Mesmas cargas, metade das séries, sem intervalado' },
];

export function buscarFase(id) {
  return FASES.find((fase) => fase.id === id) ?? FASES[1];
}

// Depois da semana leve, uma nova rodada começa pela Construção.
export const PROXIMA_FASE = { adaptacao: 'construcao', construcao: 'consolidacao', consolidacao: 'leve', leve: 'construcao' };

// Atalho: x('supino-maquina', 3, 10, 12). Exercícios em segundos usam min e max em segundos.
const x = (id, series, min, max, extras = {}) => ({ id, series, min, max, ...extras });

// Treinos do plano, cada um com a letra da anilha, o nome, o foco e os
// exercícios na ordem. A letra vem daqui, e não da posição na semana: no plano
// dela o Treino E é sempre o E, em qualquer sequência.
//
// "so4" = só com 4 dias; com 5 ou 6, o core vai para o dia de Cardio + core e
// a elevação lateral sai.
const TREINOS = {
  // Corpo inteiro (1 a 3 dias).
  'inteiro-a': {
    letra: 'A', nome: 'Treino A', foco: 'Corpo inteiro',
    linhas: [
      x('agachamento-smith', 3, 10, 12),
      x('elevacao-pelvica', 3, 10, 12),
      x('supino-maquina', 3, 10, 12),
      x('puxada-frente', 3, 10, 12),
      x('cadeira-abdutora', 2, 12, 15),
      x('triceps-polia', 2, 12, 15),
      x('prancha-inclinada', 2, 20, 30),
    ],
  },
  'inteiro-b': {
    letra: 'B', nome: 'Treino B', foco: 'Corpo inteiro',
    linhas: [
      x('stiff-smith', 3, 10, 12),
      x('mesa-flexora', 3, 12, 15),
      x('remada-baixa', 3, 10, 12),
      x('desenvolvimento-maquina', 3, 10, 12),
      x('cadeira-extensora', 2, 12, 15),
      x('rosca-polia', 2, 12, 15),
      x('prancha', 2, 20, 30),
    ],
  },
  'inteiro-c': {
    letra: 'C', nome: 'Treino C', foco: 'Corpo inteiro',
    linhas: [
      x('agachamento-smith', 3, 10, 12),
      x('gluteo-polia', 3, 12, 15),
      x('supino-smith', 3, 10, 12),
      x('remada-maquina', 3, 10, 12),
      x('cadeira-adutora', 2, 12, 15),
      x('elevacao-lateral-polia', 2, 12, 15),
      x('abdominal-maquina', 2, 12, 15),
    ],
  },

  // Inferior e superior (4 a 6 dias).
  'inferior-a': {
    letra: 'A', nome: 'Treino A', foco: 'Inferior A: pernas e glúteo',
    linhas: [
      x('agachamento-smith', 3, 10, 12),
      x('cadeira-extensora', 2, 12, 15),
      x('elevacao-pelvica', 3, 10, 12),
      x('cadeira-abdutora', 2, 12, 15),
      x('panturrilha', 2, 12, 15),
      x('prancha-inclinada', 2, 20, 30, { so4: true }),
    ],
  },
  'superior-a': {
    letra: 'B', nome: 'Treino B', foco: 'Superior A: costas, peito e braço',
    linhas: [
      x('puxada-frente', 3, 10, 12),
      x('supino-maquina', 3, 10, 12),
      x('remada-baixa', 3, 10, 12),
      x('desenvolvimento-maquina', 3, 10, 12),
      x('rosca-polia', 2, 12, 15),
      x('elevacao-lateral-polia', 2, 12, 15, { so4: true }),
    ],
  },
  'inferior-b': {
    letra: 'C', nome: 'Treino C', foco: 'Inferior B: posterior e glúteo',
    linhas: [
      x('stiff-smith', 3, 10, 12),
      x('agachamento-smith', 3, 10, 12),
      x('mesa-flexora', 2, 12, 15),
      x('gluteo-polia', 2, 12, 15),
      x('cadeira-adutora', 2, 12, 15),
      x('prancha', 2, 20, 30, { so4: true }),
    ],
  },
  'superior-b': {
    letra: 'D', nome: 'Treino D', foco: 'Superior B: costas, peito e ombro',
    linhas: [
      x('remada-maquina', 3, 10, 12),
      x('supino-smith', 3, 10, 12),
      x('puxada-frente', 3, 10, 12),
      x('face-pull', 2, 12, 15),
      x('triceps-polia', 2, 12, 15),
      x('abdominal-maquina', 2, 12, 15, { so4: true }),
    ],
  },

  // Dias de cardio (5 e 6 dias). Na tela do Ciclo, a ordem dos dias a mais
  // mostra o rótulo do dia, e não "Treino E" e "Treino F".
  'cardio-core': {
    letra: 'E', nome: 'Treino E', foco: 'Cardio + core', rotuloNaOrdem: 'Cardio + core',
    linhas: [
      x('prancha-inclinada', 2, 20, 30),
      x('dead-bug', 2, 8, 12),
      x('abdominal-maquina', 2, 12, 15),
    ],
  },
  'cardio-longo': {
    letra: 'F', nome: 'Treino F', foco: 'Cardio longo', rotuloNaOrdem: 'Cardio longo',
    linhas: [],
  },
};

// Opções por dias na semana: sequência da fila, tempo e cardio de cada treino.
//
// - intervalado: treino que leva os tiros da semana.
// - intervaladoExtra: o 2º intervalado da semana, só na Consolidação.
// - maisSeries: quantos exercícios do começo levam 1 série a mais (o plano
//   de emagrecimento não usa; é o mesmo campo do de hipertrofia).
export const OPCOES = {
  1: { sequencia: ['inteiro-a'], tempo: '1h30', cardio: [30, 40], intervalado: null, intervaladoExtra: null, maisSeries: 0, nome: 'Corpo inteiro, 1 treino', descricao: 'Para semana muito corrida: só o Treino A. Não serve de rotina.' },
  2: { sequencia: ['inteiro-a', 'inteiro-b'], tempo: '1h30', cardio: [30, 40], intervalado: 'inteiro-b', intervaladoExtra: null, maisSeries: 0, nome: 'Corpo inteiro em 2 treinos', descricao: 'A e B trabalham o corpo todo. Se der, some 2 cardios de 30 min em outros dias.' },
  3: { sequencia: ['inteiro-a', 'inteiro-b', 'inteiro-c'], tempo: '1h20', cardio: [25, 30], intervalado: 'inteiro-c', intervaladoExtra: null, maisSeries: 0, nome: 'Corpo inteiro em 3 treinos', descricao: 'A, B e C trabalham o corpo todo, com exercícios diferentes. É o jeito de começar.' },
  4: { sequencia: ['inferior-a', 'superior-a', 'inferior-b', 'superior-b'], tempo: '1h10', cardio: [25, 30], intervalado: 'superior-b', intervaladoExtra: null, maisSeries: 0, nome: 'Inferior e superior', descricao: 'Dois treinos de pernas e dois de tronco, alternados. Para depois de 6 a 8 semanas de constância.' },
  5: { sequencia: ['inferior-a', 'superior-a', 'cardio-core', 'inferior-b', 'superior-b'], tempo: '1h', cardio: [20, 25], intervalado: 'superior-b', intervaladoExtra: 'cardio-core', maisSeries: 0, nome: 'Inferior, superior e cardio', descricao: 'Os 4 treinos e um dia de Cardio + core no meio. Para quando 4 dias já estiverem fáceis.' },
  6: { sequencia: ['inferior-a', 'superior-a', 'cardio-core', 'inferior-b', 'superior-b', 'cardio-longo'], tempo: '1h', cardio: [20, 25], intervalado: 'superior-b', intervaladoExtra: 'cardio-core', maisSeries: 0, nome: '5 dias + cardio longo', descricao: 'Só com folga na rotina, e sempre com 1 dia de descanso.' },
};

// Dias a mais na semana. Depois que ela faz os treinos da semana, o botão
// "Adicionar treino" do Início traz o próximo desta ordem, conforme os dias do
// ciclo. Com 1 ou 2 dias, entra o C e depois o A e o B de novo; com 3, um
// Inferior e depois um Superior (A e B se alternam a cada vez que ela
// adiciona). O 6º treino da semana é sempre o Cardio longo, e o 7º dia é
// descanso. O treino adicionado vale só para aquela semana.
const treino = (chave) => ({ chave });
const grupo = (id) => ({ grupo: id });

export const DIAS_A_MAIS = {
  1: [treino('inteiro-b'), treino('inteiro-c'), treino('inteiro-a'), treino('inteiro-b'), treino('cardio-longo')],
  2: [treino('inteiro-c'), treino('inteiro-a'), treino('inteiro-b'), treino('cardio-longo')],
  3: [grupo('inferior'), grupo('superior'), treino('cardio-longo')],
  4: [treino('cardio-core'), treino('cardio-longo')],
  5: [treino('cardio-longo')],
  6: [],
};

export const MAXIMO_DE_TREINOS_NA_SEMANA = 6;

// Inferior e Superior que entram como dia a mais numa semana de corpo inteiro
// (versão de 4 dias): alternam A e B a cada vez que ela faz um. Em "comoExtra"
// eles ganham nome próprio e as anilhas I e S, para não se confundirem com os
// treinos A, B e C de corpo inteiro.
export const GRUPOS_A_MAIS = {
  inferior: {
    nome: 'Inferior',
    chaves: ['inferior-a', 'inferior-b'],
    comoExtra: {
      'inferior-a': { letra: 'I', nome: 'Inferior A', foco: 'Pernas e glúteo' },
      'inferior-b': { letra: 'I', nome: 'Inferior B', foco: 'Posterior e glúteo' },
    },
  },
  superior: {
    nome: 'Superior',
    chaves: ['superior-a', 'superior-b'],
    comoExtra: {
      'superior-a': { letra: 'S', nome: 'Superior A', foco: 'Costas, peito e braço' },
      'superior-b': { letra: 'S', nome: 'Superior B', foco: 'Costas, peito e ombro' },
    },
  },
};

// Dias só de cardio (5 e 6 dias).
export const DIAS_DE_CARDIO = {
  'cardio-core': { chave: 'core', minutos: [40, 45], primeiro: true, como: 'Alterne bike e elíptico, começando pela bike. Depois, o core.' },
  'cardio-longo': { chave: 'longo', minutos: [45, 55], primeiro: true, como: 'Bike, elíptico ou hidroginástica, tudo em ritmo moderado.' },
};

export const DESCANSO = { segundos: [60, 90] };

export function buscarModelo(chave) {
  return TREINOS[chave] ?? null;
}

export function linhasDoTreino(chave) {
  return TREINOS[chave]?.linhas ?? [];
}

export function focoDoTreino(chave) {
  return TREINOS[chave]?.foco ?? '';
}

export function nomeDoModelo(chave) {
  return TREINOS[chave]?.nome ?? '';
}
