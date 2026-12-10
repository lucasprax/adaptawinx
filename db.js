import fs from 'fs';
import path from 'path';
import pg from 'pg';

const { Pool } = pg;

const dbPath = process.env.DB_PATH || path.resolve(process.cwd(), 'adaptawinx_db.json');

const initialData = {
  users: [
    {
      id: 'user-1',
      name: 'Estudante AdaptaWinx',
      email: 'aluno@escola.edu.br',
      password: '123',
      role: 'Aluno',
      serie: '1º Ano',
      turma: '1 A',
      matricula: '2026101',
      createdAt: new Date().toISOString()
    },
    {
      id: 'user-2',
      name: 'Prof. Mariana Silva',
      email: 'professor@escola.edu.br',
      password: '123',
      role: 'Professor',
      serie: '1º Ano',
      turma: '1 A',
      matricula: 'PROF-001',
      createdAt: new Date().toISOString()
    }
  ],
  preferences: [
    {
      userEmail: 'aluno@escola.edu.br',
      needs: ['TEA', 'TDAH'],
      style: 'Visual',
      observations: 'Prefiro tópicos curtos, linguagem direta e exemplos visuais do dia a dia.',
      updatedAt: new Date().toISOString()
    }
  ],
  materials: [
    {
      id: 'mat-1',
      title: 'Física – Leis de Newton e Dinâmica',
      subject: 'Exatas e Natureza',
      turma: '1 A',
      serie: '1º Ano',
      authorName: 'Prof. Mariana Silva',
      originalText:
        'A Primeira Lei de Newton (Inércia) afirma que um corpo em repouso permanece em repouso e um corpo em movimento retilíneo uniforme mantém sua velocidade constante, a menos que uma força resultante não nula atue sobre ele. A Segunda Lei estabelece que a aceleração adquirida por um corpo é diretamente proporcional à força resultante e inversamente proporcional à sua massa (F = m × a). Já a Terceira Lei determina que toda força de ação corresponde a uma força de reação de igual módulo e direção, porém em sentido contrário.',
      adaptedText:
        'As 3 Leis de Newton explicam por que as coisas se mexem ou ficam paradas:\n\n1. Lei da Inércia: Uma bola parada só começa a rolar se alguém chutar. Se já estiver rolando, só para se algo frear.\n2. Lei da Força (F = m × a): Quanto mais pesado o objeto, mais força você precisa fazer para empurrar!\n3. Ação e Reação: Quando você empurra a parede com força, a parede empurra você de volta na mesma intensidade.',
      bulletPoints: [
        '1ª Lei (Inércia): Objetos parados tendem a continuar parados.',
        '2ª Lei (F = m × a): Objetos mais pesados exigem mais força para acelerar.',
        '3ª Lei (Ação e Reação): Toda força tem uma resposta igual no sentido oposto.'
      ],
      mindMap: {
        root: 'Leis de Newton',
        branches: [
          { label: '1ª Lei: Inércia', children: ['Parado continua parado', 'Em movimento continua'] },
          { label: '2ª Lei: F = m × a', children: ['Força (N)', 'Massa (kg) × Aceleração'] },
          { label: '3ª Lei: Ação e Reação', children: ['Mesma intensidade', 'Sentidos opostos'] }
        ]
      },
      flashcards: [
        { front: 'O que diz a 1ª Lei de Newton (Inércia)?', back: 'Um objeto parado continua parado até que uma força externa o movimente.' },
        { front: 'Qual é a fórmula da 2ª Lei de Newton?', back: 'F = m × a (Força = Massa vezes Aceleração).' },
        { front: 'O que acontece na 3ª Lei de Newton?', back: 'Toda ação gera uma reação de igual intensidade e sentido oposto.' }
      ],
      audioSpeech:
        'Leis de Newton explicadas de forma simples. Primeira lei, Inércia: um objeto parado continua parado até alguém empurrar. Segunda lei: força é igual a massa vezes aceleração, ou seja, objetos mais pesados precisam de mais força. Terceira lei: toda ação gera uma reação no sentido contrário.',
      tags: ['TEA', 'TDAH', '1º Ano', 'Turma 1 A'],
      createdAt: new Date().toISOString()
    },
    {
      id: 'mat-2',
      title: 'História – Era Vargas e Transformações Sociais',
      subject: 'Ciências Humanas',
      turma: '1 A',
      serie: '1º Ano',
      authorName: 'Prof. Mariana Silva',
      originalText:
        'O período conhecido como Era Vargas (1930–1945) marcou profundamente a história política e econômica do Brasil. Dividido em Governo Provisório, Governo Constitucional e Estado Novo, promoveu forte centralização do poder, substituição de importações, criação de empresas estatais estratégicas como a Companhia Siderúrgica Nacional (CSN) e a consolidação dos direitos trabalhistas urbanos por meio da CLT em 1943.',
      adaptedText:
        'A Era Vargas durou 15 anos (1930 a 1945) e transformou o Brasil de um país rural em um país mais industrial:\n\n• Criou a CLT (1943): carteira de trabalho assinada, férias remuneradas e salário mínimo.\n• Incentivou a indústria nacional criando empresas como a CSN (aço) e a Vale.\n• Passou por 3 fases: Governo Provisório, Constitucional e Estado Novo (período autoritário).',
      bulletPoints: [
        'Período: de 1930 até 1945 (15 anos no poder).',
        'CLT (1943): organizou os direitos dos trabalhadores urbanos.',
        'Industrialização: criação da CSN para produzir aço no Brasil.'
      ],
      mindMap: {
        root: 'Era Vargas (1930–1945)',
        branches: [
          { label: '3 Fases Políticas', children: ['Governo Provisório', 'Constitucional', 'Estado Novo'] },
          { label: 'Direitos (CLT 1943)', children: ['Salário Mínimo', 'Carteira Assinada', 'Férias'] },
          { label: 'Indústria Nacional', children: ['CSN (Siderurgia)', 'Crescimento das cidades'] }
        ]
      },
      flashcards: [
        { front: 'Em que período aconteceu a Era Vargas?', back: 'Entre 1930 e 1945 (15 anos).' },
        { front: 'O que é a CLT criada em 1943?', back: 'Consolidação das Leis do Trabalho: garantiu direitos como férias, jornada de 8h e salário mínimo.' },
        { front: 'Qual grande estatal de aço surgiu na Era Vargas?', back: 'A Companhia Siderúrgica Nacional (CSN).' }
      ],
      audioSpeech:
        'Era Vargas, de 1930 a 1945. Getúlio Vargas impulsionou a indústria brasileira, fundou a Companhia Siderúrgica Nacional e criou a CLT em 1943, garantindo direitos trabalhistas como salário mínimo e férias.',
      tags: ['Dislexia', 'Resumo em Tópicos', 'Turma 1 A'],
      createdAt: new Date().toISOString()
    },
    {
      id: 'mat-3',
      title: 'Linguagens – Figuras de Linguagem no Dia a Dia',
      subject: 'Linguagens',
      turma: '1 A',
      serie: '1º Ano',
      authorName: 'Prof. Mariana Silva',
      originalText:
        'As figuras de linguagem são recursos estilísticos empregados para ampliar a expressividade dos textos literários e cotidianos, conferindo sentidos conotativos às palavras. Entre as principais destacam-se a metáfora (comparação implícita), a hipérbole (exagero intencional) e a personificação ou prosopopeia (atribuição de características humanas a seres inanimados).',
      adaptedText:
        'Figuras de linguagem são formas criativas de falar para deixar uma frase mais expressiva (sentido figurado — não literal!):\n\n• Metáfora: Comparação direta sem usar "como". Ex.: "Ele tem um coração de ouro" (significa que é muito bondoso).\n• Hipérbole: Exagero de propósito. Ex.: "Esperei mil anos na fila" (significa que demorou muito).\n• Personificação: Dar ações humanas a objetos ou natureza. Ex.: "O vento cantava lá fora".',
      bulletPoints: [
        'Atenção (TEA): Frases figuradas não devem ser lidas ao pé da letra.',
        'Metáfora: comparação escondida ("coração de ouro" = bondoso).',
        'Hipérbole: exagero proposital ("morrendo de fome" = muita fome).'
      ],
      mindMap: {
        root: 'Figuras de Linguagem',
        branches: [
          { label: 'Metáfora', children: ['Comparação implícita', 'Ex: Coração de ouro'] },
          { label: 'Hipérbole', children: ['Exagero expressivo', 'Ex: Chorou rios'] },
          { label: 'Personificação', children: ['Ação humana em objetos', 'Ex: O sol sorriu'] }
        ]
      },
      flashcards: [
        { front: 'O que significa a metáfora "coração de ouro"?', back: 'Significa que a pessoa é muito gentil e bondosa (não é ouro de verdade).' },
        { front: 'O que é uma hipérbole?', back: 'Um exagero intencional para dar ênfase, como "já te falei um milhão de vezes".' },
        { front: 'O que é personificação?', back: 'Dar características humanas a objetos ou elementos da natureza, como "o vento sussurrou".' }
      ],
      audioSpeech:
        'Figuras de linguagem no dia a dia. Metáfora é uma comparação implícita, como dizer coração de ouro para alguém bondoso. Hipérbole é um exagero proposital, como dizer que esperou mil anos.',
      tags: ['TEA', 'Linguagem Direta', '1º Ano'],
      createdAt: new Date().toISOString()
    },
    {
      id: 'mat-4',
      title: 'Informática – Lógica de Programação e Algoritmos',
      subject: 'Informática',
      turma: '1 A',
      serie: '1º Ano',
      authorName: 'Prof. Mariana Silva',
      originalText:
        'Um algoritmo consiste em uma sequência finita e ordenada de instruções bem definidas destinadas à resolução de um problema computacional. Estruturas fundamentais incluem entrada de dados, processamento lógico com variáveis e condicionais (se/senão), laços de repetição e saída de resultados.',
      adaptedText:
        'Um algoritmo é simplesmente uma receita passo a passo para resolver um problema!\n\n• Entrada: Os ingredientes que o computador recebe.\n• Condicional (SE / SENÃO): Uma decisão. Ex.: SE estiver chovendo, leve guarda-chuva; SENÃO, vá de óculos de sol.\n• Repetição (Loop): Repetir um passo até terminar a tarefa.',
      bulletPoints: [
        'Algoritmo = passo a passo organizado (como uma receita de bolo).',
        'Variável = uma caixinha com nome que guarda um valor na memória.',
        'Condicional (SE/SENÃO) = permite que o programa tome decisões.'
      ],
      mindMap: {
        root: 'Algoritmos & Lógica',
        branches: [
          { label: 'Passo a Passo', children: ['Entrada', 'Processamento', 'Saída'] },
          { label: 'Decisões', children: ['SE (if)', 'SENÃO (else)'] },
          { label: 'Memória', children: ['Variáveis', 'Repetições (Loops)'] }
        ]
      },
      flashcards: [
        { front: 'O que é um algoritmo?', back: 'Uma sequência organizada de passos para resolver uma tarefa ou problema.' },
        { front: 'Para que serve uma variável?', back: 'Para guardar dados (como um nome ou pontuação) na memória do programa.' }
      ],
      audioSpeech:
        'Lógica de programação e algoritmos. Um algoritmo é um passo a passo organizado, parecido com uma receita. Usamos variáveis para guardar informações e condicionais SE e SENÃO para tomar decisões.',
      tags: ['TDAH', 'Visual', 'Turma 1 A'],
      createdAt: new Date().toISOString()
    }
  ],
  quizzes: [
    {
      key: 'fisica',
      topic: 'Física – Leis de Newton',
      questions: [
        {
          question: '1. O que diz a Primeira Lei de Newton (Lei da Inércia)?',
          options: [
            'Um corpo em repouso tende a permanecer em repouso se nenhuma força agir sobre ele.',
            'Todos os objetos caem na mesma velocidade sempre.',
            'A força é igual à massa multiplicada pela velocidade final.'
          ],
          correct: 0,
          explanation:
            'Exato! Na inércia, um objeto parado não se move sozinho sem uma força externa.'
        },
        {
          question:
            '2. Se você aplicar a mesma força em um carrinho leve e em um carro pesado, qual acelera mais rápido?',
          options: [
            'O carro pesado.',
            'O carrinho leve.',
            'Ambos aceleram exatamente da mesma forma.'
          ],
          correct: 1,
          explanation:
            'Correto! Quanto menor a massa de um objeto, maior a aceleração para a mesma força (F = m × a).'
        },
        {
          question: '3. Qual é o conceito principal da Terceira Lei de Newton?',
          options: [
            'Ação e Reação: Toda ação gera uma reação de igual intensidade e sentido oposto.',
            'Gravidade zero em todo o planeta.',
            'Energia não pode ser transformada.'
          ],
          correct: 0,
          explanation:
            'Perfeito! Para toda força de ação existe uma força de reação oposta.'
        }
      ]
    },
    {
      key: 'historia',
      topic: 'História – Era Vargas',
      questions: [
        {
          question:
            '1. O que foi criado durante o governo de Getúlio Vargas para garantir direitos aos trabalhadores?',
          options: [
            'A CLT (Consolidação das Leis do Trabalho).',
            'A Declaração de Independência.',
            'O Tratado de Tordesilhas.'
          ],
          correct: 0,
          explanation: 'Correto! A CLT unificou as leis trabalhistas do Brasil.'
        },
        {
          question: '2. Em qual período ocorreu o governo de Getúlio Vargas?',
          options: ['Entre 1930 e 1945.', 'Entre 1800 e 1815.', 'Entre 2000 e 2010.'],
          correct: 0,
          explanation: 'Exato! A Era Vargas iniciou com a Revolução de 1930.'
        },
        {
          question:
            '3. Qual empresa estatal importante foi criada na Era Vargas para impulsionar a indústria?',
          options: [
            'Companhia Siderúrgica Nacional (CSN).',
            'Banco Central Europeu.',
            'Agência Espacial.'
          ],
          correct: 0,
          explanation: 'Muito bem! A CSN ajudou na industrialização do país.'
        }
      ]
    },
    {
      key: 'biologia',
      topic: 'Biologia – Célula e Vida',
      questions: [
        {
          question: '1. Qual estrutura protege a célula e controla o que entra e sai dela?',
          options: ['Membrana Plasmática.', 'Parede de Cristal.', 'Núcleo Atômico.'],
          correct: 0,
          explanation: 'Correto! A membrana plasmática funciona como um portão seletivo.'
        },
        {
          question: '2. Onde fica armazenado o material genético (DNA) na célula eucariótica?',
          options: ['No Núcleo.', 'No Lixo celular.', 'Fora da célula.'],
          correct: 0,
          explanation: 'Exato! O núcleo abriga e protege o DNA celular.'
        },
        {
          question: '3. Qual a função principal das mitocôndrias?',
          options: [
            'Produzir energia para a célula.',
            'Transportar sangue.',
            'Fazer a digestão dos ossos.'
          ],
          correct: 0,
          explanation: 'Perfeito! As mitocôndrias são as usinas de energia da célula.'
        }
      ]
    }
  ],
  quiz_results: []
};

// ── Mode Detection (Postgres on Vercel / Cloud vs Local JSON) ────────────────
function getConnectionString() {
  const direct = (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.POSTGRES_URL_NON_POOLING ||
    ''
  ).trim();
  if (direct) return direct;

  // Support custom-prefixed Vercel Storage env vars (e.g. NEON_DATABASE_URL, STORAGE_POSTGRES_URL)
  for (const [key, val] of Object.entries(process.env)) {
    if (
      typeof val === 'string' &&
      (key.endsWith('_DATABASE_URL') || key.endsWith('_POSTGRES_URL') || key.endsWith('_POSTGRES_PRISMA_URL')) &&
      (val.startsWith('postgres://') || val.startsWith('postgresql://'))
    ) {
      return val.trim();
    }
  }
  return '';
}

export function isPostgresMode() {
  return getConnectionString().length > 0;
}

export function getDbMode() {
  if (isPostgresMode()) return 'postgres';
  if (process.env.VERCEL) return 'unconfigured';
  return 'local-json';
}

// ── Postgres Driver (tables prefixed with aw_ to avoid any collisions) ───────
let pgPool = null;
let pgSchemaReady = null;

function getPool() {
  if (!pgPool) {
    const connectionString = getConnectionString();
    if (!connectionString) {
      throw new Error(
        'Banco de dados não configurado. Conecte um Postgres na aba Storage da Vercel (DATABASE_URL).'
      );
    }
    const isLocal =
      connectionString.includes('localhost') ||
      connectionString.includes('127.0.0.1') ||
      connectionString.includes('sslmode=disable');

    pgPool = new Pool({
      connectionString,
      ssl: isLocal ? false : { rejectUnauthorized: false },
      max: 5,
      idleTimeoutMillis: 15000,
      connectionTimeoutMillis: 10000
    });
  }
  return pgPool;
}

async function ensurePgSchema() {
  if (pgSchemaReady) return pgSchemaReady;
  pgSchemaReady = (async () => {
    const pool = getPool();
    await pool.query(`
      CREATE TABLE IF NOT EXISTS aw_users (
        email TEXT PRIMARY KEY,
        data JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS aw_preferences (
        user_email TEXT PRIMARY KEY,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS aw_materials (
        id TEXT PRIMARY KEY,
        seq BIGSERIAL,
        data JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS aw_quizzes (
        key TEXT PRIMARY KEY,
        seq BIGSERIAL,
        data JSONB NOT NULL
      );

      CREATE TABLE IF NOT EXISTS aw_quiz_results (
        id TEXT PRIMARY KEY,
        user_email TEXT NOT NULL,
        seq BIGSERIAL,
        data JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_aw_quiz_results_email ON aw_quiz_results (user_email);
    `);

    const { rows: userCount } = await pool.query(`SELECT COUNT(*)::int AS c FROM aw_users`);
    if (userCount[0].c === 0) {
      for (const u of initialData.users) {
        await pool.query(
          `INSERT INTO aw_users (email, data) VALUES ($1, $2::jsonb) ON CONFLICT (email) DO NOTHING`,
          [u.email.toLowerCase(), JSON.stringify(u)]
        );
      }
      for (const pref of initialData.preferences) {
        await pool.query(
          `INSERT INTO aw_preferences (user_email, data) VALUES ($1, $2::jsonb) ON CONFLICT (user_email) DO NOTHING`,
          [pref.userEmail.toLowerCase(), JSON.stringify(pref)]
        );
      }
    }

    const { rows: matCount } = await pool.query(`SELECT COUNT(*)::int AS c FROM aw_materials`);
    if (matCount[0].c === 0) {
      for (let i = initialData.materials.length - 1; i >= 0; i--) {
        const m = initialData.materials[i];
        await pool.query(
          `INSERT INTO aw_materials (id, data) VALUES ($1, $2::jsonb) ON CONFLICT (id) DO NOTHING`,
          [m.id, JSON.stringify(m)]
        );
      }
    }

    const { rows: quizCount } = await pool.query(`SELECT COUNT(*)::int AS c FROM aw_quizzes`);
    if (quizCount[0].c === 0) {
      for (const q of initialData.quizzes) {
        await pool.query(
          `INSERT INTO aw_quizzes (key, data) VALUES ($1, $2::jsonb) ON CONFLICT (key) DO NOTHING`,
          [q.key, JSON.stringify(q)]
        );
      }
    }
  })().catch((err) => {
    pgSchemaReady = null;
    throw err;
  });
  return pgSchemaReady;
}

// ── Local JSON Fallback Driver ───────────────────────────────────────────────
function ensureLocalInit() {
  if (process.env.VERCEL && !isPostgresMode()) {
    throw new Error(
      'Banco de dados não configurado na Vercel. Conecte um Postgres na aba Storage da Vercel (DATABASE_URL).'
    );
  }
  if (!fs.existsSync(dbPath)) {
    fs.writeFileSync(dbPath, JSON.stringify(initialData, null, 2), 'utf8');
  }
}

export function readDb() {
  try {
    ensureLocalInit();
    const data = fs.readFileSync(dbPath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Erro ao ler banco AdaptaWinx:', error);
    return { ...initialData };
  }
}

export function writeDb(data) {
  try {
    ensureLocalInit();
    fs.writeFileSync(dbPath, JSON.stringify(data, null, 2), 'utf8');
  } catch (error) {
    console.error('Erro ao gravar banco AdaptaWinx:', error);
  }
}

export async function initDb() {
  if (isPostgresMode()) {
    await ensurePgSchema();
    return;
  }
  if (process.env.VERCEL) return;
  ensureLocalInit();
}

// ── Unified Async Data Access Layer ──────────────────────────────────────────
export const db = {
  getUsers: async () => {
    if (isPostgresMode()) {
      await ensurePgSchema();
      const { rows } = await getPool().query(`SELECT data FROM aw_users`);
      return rows.map((r) => r.data);
    }
    return readDb().users || [];
  },

  findUserByEmail: async (email) => {
    if (!email) return null;
    if (isPostgresMode()) {
      await ensurePgSchema();
      const { rows } = await getPool().query(
        `SELECT data FROM aw_users WHERE email = $1 LIMIT 1`,
        [email.toLowerCase()]
      );
      return rows[0]?.data || null;
    }
    const users = readDb().users || [];
    return users.find((u) => u.email.toLowerCase() === email.toLowerCase()) || null;
  },

  insertUser: async (user) => {
    if (isPostgresMode()) {
      await ensurePgSchema();
      await getPool().query(
        `INSERT INTO aw_users (email, data) VALUES ($1, $2::jsonb)`,
        [user.email.toLowerCase(), JSON.stringify(user)]
      );
      return user;
    }
    const data = readDb();
    data.users = data.users || [];
    data.users.push(user);
    writeDb(data);
    return user;
  },

  updateUser: async (email, updates) => {
    if (isPostgresMode()) {
      await ensurePgSchema();
      const { rows } = await getPool().query(
        `UPDATE aw_users SET data = data || $2::jsonb WHERE email = $1 RETURNING data`,
        [email.toLowerCase(), JSON.stringify(updates)]
      );
      return rows[0]?.data || null;
    }
    const data = readDb();
    data.users = data.users || [];
    const idx = data.users.findIndex((u) => u.email.toLowerCase() === email.toLowerCase());
    if (idx >= 0) {
      data.users[idx] = { ...data.users[idx], ...updates };
      writeDb(data);
      return data.users[idx];
    }
    return null;
  },

  getPreferences: async (email) => {
    if (!email) return null;
    if (isPostgresMode()) {
      await ensurePgSchema();
      const { rows } = await getPool().query(
        `SELECT data FROM aw_preferences WHERE user_email = $1 LIMIT 1`,
        [email.toLowerCase()]
      );
      return rows[0]?.data || null;
    }
    const prefs = readDb().preferences || [];
    return prefs.find((p) => p.userEmail.toLowerCase() === email.toLowerCase()) || null;
  },

  savePreferences: async (userEmail, prefData) => {
    const updated = { userEmail, ...prefData, updatedAt: new Date().toISOString() };
    if (isPostgresMode()) {
      await ensurePgSchema();
      await getPool().query(
        `INSERT INTO aw_preferences (user_email, data, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (user_email) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()`,
        [userEmail.toLowerCase(), JSON.stringify(updated)]
      );
      return updated;
    }
    const data = readDb();
    data.preferences = data.preferences || [];
    const idx = data.preferences.findIndex(
      (p) => p.userEmail.toLowerCase() === userEmail.toLowerCase()
    );
    if (idx >= 0) {
      data.preferences[idx] = updated;
    } else {
      data.preferences.push(updated);
    }
    writeDb(data);
    return updated;
  },

  getMaterials: async () => {
    if (isPostgresMode()) {
      await ensurePgSchema();
      const { rows } = await getPool().query(`SELECT data FROM aw_materials ORDER BY seq DESC`);
      return rows.map((r) => r.data);
    }
    return readDb().materials || [];
  },

  getMaterialById: async (id) => {
    if (!id) return null;
    if (isPostgresMode()) {
      await ensurePgSchema();
      const { rows } = await getPool().query(`SELECT data FROM aw_materials WHERE id = $1 LIMIT 1`, [id]);
      return rows[0]?.data || null;
    }
    const mats = readDb().materials || [];
    return mats.find((m) => m.id === id) || null;
  },

  insertMaterial: async (mat) => {
    if (isPostgresMode()) {
      await ensurePgSchema();
      await getPool().query(
        `INSERT INTO aw_materials (id, data) VALUES ($1, $2::jsonb)
         ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data`,
        [mat.id, JSON.stringify(mat)]
      );
      return mat;
    }
    const data = readDb();
    data.materials = data.materials || [];
    const idx = data.materials.findIndex((m) => m.id === mat.id);
    if (idx >= 0) data.materials[idx] = mat;
    else data.materials.unshift(mat);
    writeDb(data);
    return mat;
  },

  deleteMaterial: async (id) => {
    if (isPostgresMode()) {
      await ensurePgSchema();
      await getPool().query(`DELETE FROM aw_materials WHERE id = $1`, [id]);
      return true;
    }
    const data = readDb();
    data.materials = (data.materials || []).filter((m) => m.id !== id);
    writeDb(data);
    return true;
  },

  getQuizzes: async () => {
    if (isPostgresMode()) {
      await ensurePgSchema();
      const { rows } = await getPool().query(`SELECT data FROM aw_quizzes ORDER BY seq DESC`);
      return rows.map((r) => r.data);
    }
    return readDb().quizzes || [];
  },

  insertQuiz: async (quiz) => {
    if (isPostgresMode()) {
      await ensurePgSchema();
      await getPool().query(
        `INSERT INTO aw_quizzes (key, data) VALUES ($1, $2::jsonb)
         ON CONFLICT (key) DO UPDATE SET data = EXCLUDED.data`,
        [quiz.key, JSON.stringify(quiz)]
      );
      return quiz;
    }
    const data = readDb();
    data.quizzes = data.quizzes || [];
    const idx = data.quizzes.findIndex((q) => q.key === quiz.key);
    if (idx >= 0) data.quizzes[idx] = quiz;
    else data.quizzes.unshift(quiz);
    writeDb(data);
    return quiz;
  },

  saveQuizResult: async (result) => {
    const entry = {
      id: `res-${Date.now()}`,
      ...result,
      createdAt: new Date().toISOString()
    };
    if (isPostgresMode()) {
      await ensurePgSchema();
      await getPool().query(
        `INSERT INTO aw_quiz_results (id, user_email, data) VALUES ($1, $2, $3::jsonb)`,
        [entry.id, (result.userEmail || '').toLowerCase(), JSON.stringify(entry)]
      );
      return entry;
    }
    const data = readDb();
    data.quiz_results = data.quiz_results || [];
    data.quiz_results.push(entry);
    writeDb(data);
    return entry;
  },

  getQuizResults: async (email) => {
    if (!email) return [];
    if (isPostgresMode()) {
      await ensurePgSchema();
      const { rows } = await getPool().query(
        `SELECT data FROM aw_quiz_results WHERE user_email = $1 ORDER BY seq DESC`,
        [email.toLowerCase()]
      );
      return rows.map((r) => r.data);
    }
    const results = readDb().quiz_results || [];
    return results.filter((r) => r.userEmail.toLowerCase() === email.toLowerCase());
  }
};
