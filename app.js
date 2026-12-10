import express from 'express';
import cors from 'cors';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { db, initDb, getDbMode } from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// ── Security: Password Hashing (scrypt) & HMAC Token Signing ────────────────
const AUTH_SECRET = process.env.AUTH_SECRET || 'adaptawinx-secure-hmac-key-2026';

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

function verifyPassword(password, stored) {
  if (!stored) return { valid: false, needsUpgrade: false };
  if (stored.startsWith('scrypt$')) {
    const parts = stored.split('$');
    if (parts.length !== 3) return { valid: false, needsUpgrade: false };
    const [, salt, hashHex] = parts;
    const derived = crypto.scryptSync(String(password), salt, 64);
    const storedBuf = Buffer.from(hashHex, 'hex');
    if (derived.length !== storedBuf.length) return { valid: false, needsUpgrade: false };
    return { valid: crypto.timingSafeEqual(derived, storedBuf), needsUpgrade: false };
  }
  return { valid: stored === String(password), needsUpgrade: stored === String(password) };
}

function signToken(user) {
  const payload = Buffer.from(
    JSON.stringify({ sub: user.id, email: user.email.toLowerCase(), role: user.role || 'Aluno', iat: Date.now() })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest('base64url');
  return `aw.${payload}.${sig}`;
}

function verifyToken(token) {
  try {
    if (!token || !token.startsWith('aw.')) return null;
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [, payload, sig] = parts;
    const expected = crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest('base64url');
    if (sig !== expected) return null;
    return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

function getVerifiedAuthEmail(req) {
  const auth = req.headers['authorization'];
  if (typeof auth === 'string' && auth.startsWith('Bearer ')) {
    const decoded = verifyToken(auth.slice(7).trim());
    if (decoded?.email) return decoded.email.toLowerCase();
  }
  return null;
}

function getAuthEmail(req) {
  return (
    getVerifiedAuthEmail(req) ||
    req.headers['x-user-email'] ||
    req.query.userEmail ||
    req.body?.userEmail ||
    null
  );
}

const PRO_MODEL_ALLOWED_EMAILS = (process.env.PRO_MODEL_EMAILS || 'lucaspraxlt@gmail.com')
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

const GEMINI_PRO_MODEL = process.env.GEMINI_PRO_MODEL || 'gemini-4-carbon';
const GEMINI_STANDARD_MODEL = process.env.GEMINI_STANDARD_MODEL || 'gemini-3.8-flash';

const GEMINI_PRO_CHAIN = Array.from(new Set([
  GEMINI_PRO_MODEL,
  'gemini-4-carbon',
  'gemini-3.1-pro-preview',
  'gemini-2.5-pro',
  'gemini-3.8-flash',
  'gemini-2.5-flash'
]));

const GEMINI_STANDARD_CHAIN = Array.from(new Set([
  GEMINI_STANDARD_MODEL,
  'gemini-3.8-flash',
  'gemini-2.5-flash'
]));

const GEMINI_IMAGE_MODELS = Array.from(new Set([
  process.env.GEMINI_IMAGE_MODEL || 'gemini-3.1-flash-image',
  'gemini-3.1-flash-image',
  'gemini-2.5-flash-image'
]));

const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

// ── Safe SVG Sanitizer for AI-Generated Educational Illustrations ────────────
function sanitizeSvg(rawSvg) {
  if (!rawSvg || typeof rawSvg !== 'string') return '';
  const match = rawSvg.match(/<svg[\s\S]*?<\/svg>/i);
  if (!match) return '';
  return match[0]
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/\son[a-z]+\s*=\s*["'][^"']*["']/gi, '')
    .replace(/javascript:/gi, '');
}

function buildFallbackSvg(title, stepLabel, accent = '#1e6b3a') {
  const safeTitle = String(title || 'Conceito').slice(0, 34).replace(/[<>&"]/g, '');
  const safeStep = String(stepLabel || 'Etapa').slice(0, 32).replace(/[<>&"]/g, '');
  return `<svg viewBox="0 0 640 260" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${safeTitle}">
    <defs>
      <linearGradient id="bgGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#edf7f0"/>
        <stop offset="100%" stop-color="#e2eff8"/>
      </linearGradient>
    </defs>
    <rect width="640" height="260" rx="22" fill="url(#bgGrad)"/>
    <circle cx="110" cy="130" r="66" fill="${accent}" fill-opacity="0.12"/>
    <circle cx="110" cy="130" r="44" fill="${accent}"/>
    <text x="110" y="142" text-anchor="middle" fill="#ffffff" font-size="30" font-weight="800" font-family="sans-serif">★</text>
    <path d="M168 130 L212 130" stroke="${accent}" stroke-width="4" stroke-dasharray="6 5" stroke-linecap="round"/>
    <polygon points="212,122 228,130 212,138" fill="${accent}"/>
    <rect x="240" y="46" width="356" height="68" rx="16" fill="#ffffff" stroke="${accent}" stroke-width="2.5"/>
    <text x="262" y="88" fill="#1d2722" font-size="19" font-weight="800" font-family="sans-serif">${safeStep}</text>
    <rect x="240" y="134" width="356" height="78" rx="16" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.8"/>
    <text x="262" y="178" fill="#475569" font-size="16" font-weight="700" font-family="sans-serif">${safeTitle}</text>
  </svg>`;
}

// ── Pedagogical Fallback NLP Engine (Illustrated Workbook Structure) ─────────
function buildPedagogicalAdaptation({
  title,
  originalText,
  profiles = ['TEA', 'TDAH'],
  generateQuiz = false
}) {
  const cleanText = String(originalText || '')
    .replace(/\r/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .trim();

  const rawSentences = cleanText
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 22);

  const keySentences =
    rawSentences.length > 0
      ? rawSentences.slice(0, 8)
      : [cleanText || `Conteúdo adaptado sobre ${title}.`];

  const isTEA = profiles.includes('TEA');
  const isTDAH = profiles.includes('TDAH');
  const isDislexia = profiles.includes('Dislexia');
  const isDiscalculia = profiles.includes('Discalculia');

  const profileNote =
    [
      isTEA ? 'Linguagem literal e previsível (TEA)' : '',
      isTDAH ? 'Blocos curtos com checklist (TDAH)' : '',
      isDislexia ? 'Frases diretas e alta legibilidade (Dislexia)' : '',
      isDiscalculia ? 'Etapas visuais passo a passo (Discalculia)' : ''
    ]
      .filter(Boolean)
      .join(' • ') || 'Adaptação Inclusiva';

  const sections = [];
  const accents = ['#1e6b3a', '#1d5b86', '#7c3aed', '#b45309'];
  for (let i = 0; i < Math.min(keySentences.length, 6); i += 2) {
    const idx = sections.length;
    const s1 = keySentences[i] || '';
    const s2 = keySentences[i + 1] || '';
    const heading =
      idx === 0
        ? '1. Entendendo a Ideia Principal'
        : idx === 1
        ? '2. Como Isso Funciona na Prática'
        : '3. O Que Mais Importa Lembrar';

    sections.push({
      step: idx + 1,
      heading,
      summaryOneLiner: s1.length > 130 ? s1.slice(0, 127) + '...' : s1,
      paragraphs: [s1, s2].filter(Boolean),
      realLifeExample: isTEA
        ? 'Pense passo a passo: leia uma frase por vez e conecte com algo concreto do seu dia.'
        : 'Dica prática: tente explicar este bloco em voz alta com suas próprias palavras.',
      keyTakeaways: [s1.slice(0, 100)].filter(Boolean),
      illustrationSvg: buildFallbackSvg(title, heading, accents[idx % accents.length]),
      illustrationCaption: `Esquema visual de apoio — ${heading}`
    });
  }

  const microBlocks = sections.map((sec) => ({
    step: sec.step,
    title: sec.heading,
    content: sec.paragraphs.join(' '),
    tip: sec.realLifeExample
  }));

  const words = cleanText
    .replace(/[^a-zA-ZÀ-ÿ\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 9);
  const uniqueHardWords = Array.from(new Set(words.map((w) => w.toLowerCase()))).slice(0, 4);
  const glossary = uniqueHardWords.map((w) => ({
    icon: '📌',
    term: w.charAt(0).toUpperCase() + w.slice(1),
    meaning: `Palavra-chave do tema "${title}". Releia a seção onde ela aparece para fixar seu sentido.`
  }));

  const exercises = sections.map((sec, idx) => ({
    number: idx + 1,
    question: `Sobre "${sec.heading}", qual afirmação resume corretamente o conteúdo?`,
    hint: `Releia a caixa "${sec.heading}" logo acima.`,
    options: [
      sec.summaryOneLiner || `Conceito central de ${title}.`,
      'O material afirma que esse assunto não tem aplicação prática.',
      'Essa afirmação contradiz diretamente o conteúdo estudado.'
    ],
    correct: 0,
    explanation: `Correto! Essa ideia está destacada em "${sec.heading}".`
  }));

  const workbook = {
    subtitle: `Apostila Inclusiva Adaptada • ${profileNote}`,
    readingTimeMinutes: Math.max(3, sections.length * 2),
    learningGoals: sections.map((s) => `Compreender ${s.heading.replace(/^\d+\.\s*/, '').toLowerCase()}`),
    sections,
    glossary,
    exercises
  };

  const bulletPoints = sections.map((s) => s.summaryOneLiner).filter(Boolean);
  const adaptedText = `${title}\n${workbook.subtitle}\n\n${sections
    .map((s) => `${s.heading}\n${s.paragraphs.join('\n')}`)
    .join('\n\n')}`;

  const mindMap = {
    root: title.slice(0, 40),
    branches: sections.map((s) => ({
      label: s.heading.replace(/^\d+\.\s*/, ''),
      children: [s.summaryOneLiner.slice(0, 62)]
    }))
  };

  const flashcards = sections.map((s) => ({
    front: `Qual é o ponto central de "${s.heading}"?`,
    back: s.summaryOneLiner
  }));

  const generatedQuiz = generateQuiz
    ? {
        key: `quiz-${Date.now()}`,
        topic: title,
        questions: exercises.map((ex) => ({
          question: `${ex.number}. ${ex.question}`,
          options: ex.options,
          correct: ex.correct,
          explanation: ex.explanation
        }))
      }
    : null;

  return {
    workbook,
    adaptedText,
    microBlocks,
    glossary,
    bulletPoints,
    mindMap,
    flashcards,
    audioSpeech: `${title}. ${sections.map((s) => `${s.heading}. ${s.paragraphs.join(' ')}`).join(' ')}`,
    generatedQuiz,
    source: 'pedagogical-engine'
  };
}

// Router para API
const apiRouter = express.Router();

// Never cache dynamic API responses in browser or edge CDN
apiRouter.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
});

apiRouter.get('/health', asyncHandler(async (_req, res) => {
  const dbMode = getDbMode();
  if (dbMode === 'unconfigured') {
    return res.status(503).json({
      status: 'unconfigured',
      service: 'AdaptaWinx API',
      db: dbMode,
      ai: Boolean(process.env.GEMINI_API_KEY),
      message: 'Adicione um banco Postgres na aba Storage da Vercel (DATABASE_URL).',
      time: new Date().toISOString()
    });
  }
  await initDb();
  res.json({
    status: 'ok',
    service: 'AdaptaWinx API',
    db: dbMode,
    ai: Boolean(process.env.GEMINI_API_KEY),
    time: new Date().toISOString()
  });
}));

// ── 1. Autenticação ──────────────────────────────────────────────────────────
apiRouter.post('/auth/register', asyncHandler(async (req, res) => {
  const { name, email, password, role, serie, turma, matricula } = req.body;
  if (!email || !password || !name) {
    return res.status(400).json({ error: 'Nome, email e senha são obrigatórios.' });
  }

  const existing = await db.findUserByEmail(email);
  if (existing) {
    return res.status(400).json({ error: 'Este e-mail já está cadastrado.' });
  }

  const newUser = {
    id: `user-${Date.now()}`,
    name: String(name).trim(),
    email: String(email).trim().toLowerCase(),
    password: hashPassword(password),
    role: role || 'Aluno',
    serie: serie || '1º Ano',
    turma: turma || '1 A',
    matricula: matricula || '',
    createdAt: new Date().toISOString()
  };

  await db.insertUser(newUser);
  const { password: _, ...userWithoutPassword } = newUser;
  return res.json({ user: userWithoutPassword, token: signToken(newUser) });
}));

apiRouter.post('/auth/login', asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'E-mail e senha são obrigatórios.' });
  }

  const user = await db.findUserByEmail(email);
  if (!user) {
    return res.status(401).json({ error: 'Credenciais inválidas. Verifique seu e-mail e senha.' });
  }

  const check = verifyPassword(password, user.password);
  if (!check.valid) {
    return res.status(401).json({ error: 'Credenciais inválidas. Verifique seu e-mail e senha.' });
  }

  if (check.needsUpgrade) {
    await db.updateUser(user.email, { password: hashPassword(password) });
  }

  const { password: _, ...userWithoutPassword } = user;
  const prefs = await db.getPreferences(user.email);
  return res.json({
    user: userWithoutPassword,
    preferences: prefs,
    token: signToken({ id: user.id || `user-${user.email}`, email: user.email, role: user.role })
  });
}));

apiRouter.get('/users/me', asyncHandler(async (req, res) => {
  const userEmail = getAuthEmail(req);
  if (!userEmail) return res.status(400).json({ error: 'Email não informado.' });

  const user = await db.findUserByEmail(String(userEmail));
  if (!user) return res.status(404).json({ error: 'Usuário não encontrado.' });

  const { password: _, ...userWithoutPassword } = user;
  const prefs = await db.getPreferences(user.email);
  return res.json({ user: userWithoutPassword, preferences: prefs });
}));

// ── 2. Dashboard Metrics (Real DB Stats) ────────────────────────────────────
apiRouter.get('/dashboard', asyncHandler(async (req, res) => {
  const userEmail = getAuthEmail(req);
  const [materials, quizzes, results, prefs] = await Promise.all([
    db.getMaterials(),
    db.getQuizzes(),
    userEmail ? db.getQuizResults(String(userEmail)) : Promise.resolve([]),
    userEmail ? db.getPreferences(String(userEmail)) : Promise.resolve(null)
  ]);

  const totalScore = results.reduce((acc, r) => acc + (Number(r.score) || 0), 0);
  const totalQuestions = results.reduce((acc, r) => acc + (Number(r.totalQuestions) || 3), 0);
  const averageAccuracy = totalQuestions > 0 ? Math.round((totalScore / totalQuestions) * 100) : 0;

  res.json({
    materialsCount: materials.length,
    quizzesAvailable: quizzes.length,
    quizzesCompleted: results.length,
    averageAccuracy,
    recentResults: results.slice(0, 5),
    preferences: prefs
  });
}));

// ── 3. Questionário de Aprendizagem / Acessibilidade ──────────────────────────
apiRouter.post('/questionnaire', asyncHandler(async (req, res) => {
  const { userEmail, needs, style, observations } = req.body;
  if (!userEmail) return res.status(400).json({ error: 'E-mail do usuário é obrigatório.' });

  const savedPref = await db.savePreferences(userEmail, {
    needs: needs || [],
    style: style || 'Visual',
    observations: observations || ''
  });

  return res.json({ success: true, preferences: savedPref });
}));

// ── 4. Materiais Adaptados ──────────────────────────────────────────────────
apiRouter.get('/materials', asyncHandler(async (_req, res) => {
  const materials = await db.getMaterials();
  return res.json(materials);
}));

apiRouter.post('/materials', asyncHandler(async (req, res) => {
  const { title, subject, turma, serie, originalText, tags, profiles, generateQuiz, authorName } = req.body;
  if (!title || !turma) {
    return res.status(400).json({ error: 'Título e turma são obrigatórios.' });
  }

  const adaptation = buildPedagogicalAdaptation({
    title,
    originalText: originalText || `Material da aula ${title} preparado para a turma ${turma}.`,
    profiles: Array.isArray(profiles) && profiles.length > 0 ? profiles : ['TEA', 'TDAH'],
    generateQuiz: Boolean(generateQuiz)
  });

  const newMaterial = {
    id: `mat-${Date.now()}`,
    title: String(title).trim(),
    subject: subject || 'Exatas e Natureza',
    turma: turma || '1 A',
    serie: serie || '1º Ano',
    authorName: authorName || 'Docente AdaptaWinx',
    originalText: originalText || `Material da aula ${title} para a turma ${turma}.`,
    adaptedText: adaptation.adaptedText,
    bulletPoints: adaptation.bulletPoints,
    mindMap: adaptation.mindMap,
    flashcards: adaptation.flashcards,
    audioSpeech: adaptation.audioSpeech,
    tags: tags || [...(profiles || ['Adaptado']), `Turma ${turma}`],
    createdAt: new Date().toISOString()
  };

  await db.insertMaterial(newMaterial);
  if (adaptation.generatedQuiz) {
    await db.insertQuiz(adaptation.generatedQuiz);
  }
  return res.status(201).json({ material: newMaterial, quiz: adaptation.generatedQuiz });
}));

apiRouter.delete('/materials/:id', asyncHandler(async (req, res) => {
  await db.deleteMaterial(req.params.id);
  res.status(204).send();
}));

// ── 5. AI Pedagogical Converter & Winx Tutor (Gemini + Fallback Engine) ──────
apiRouter.post('/ai/adapt', asyncHandler(async (req, res) => {
  const {
    title,
    subject = 'Geral',
    turma = '1 A',
    serie = '1º Ano',
    originalText = '',
    pdfBase64 = '',
    pageImages = [],
    imageBase64 = '',
    sourceFileName = '',
    profiles = ['TEA', 'TDAH'],
    generateQuiz = true,
    saveToLibrary = true,
    authorName = 'Conversor IA Winx'
  } = req.body;

  const hasText = String(originalText || '').trim().length >= 15;
  const hasPdf = typeof pdfBase64 === 'string' && pdfBase64.length > 100;
  const hasImage = typeof imageBase64 === 'string' && imageBase64.startsWith('data:image/');
  const hasPageImages = Array.isArray(pageImages) && pageImages.length > 0;

  if (!title || (!hasText && !hasPdf && !hasImage && !hasPageImages)) {
    return res.status(400).json({
      error: 'Informe um título e envie um PDF, Word (.docx), texto ou foto da página para adaptar.'
    });
  }

  let adaptation = null;
  let resolvedOriginalText = String(originalText || '').trim();
  const apiKey = process.env.GEMINI_API_KEY;
  const verifiedEmail = getVerifiedAuthEmail(req);
  const canUseProModel = Boolean(verifiedEmail && PRO_MODEL_ALLOWED_EMAILS.includes(verifiedEmail));
  const candidateModels = canUseProModel ? GEMINI_PRO_CHAIN : GEMINI_STANDARD_CHAIN;
  const aiErrors = [];

  function withTimeout(promise, ms, label) {
    let timer;
    return Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(`Timeout (${ms}ms) em ${label}`)), ms);
      })
    ]).finally(() => clearTimeout(timer));
  }

  if (apiKey) {
    const ai = new GoogleGenAI({ apiKey });
    const promptText = `Você é um Conselho Editorial de Excelência em Educação Inclusiva (Psicopedagogo especialista em TEA, TDAH, Dislexia e Discalculia + Professor Doutor da disciplina + Revisor Ortográfico/Gramatical Sênior + Diretor de Arte de Livro Didático).

Sua missão é ANALISAR PROFUNDAMENTE o material enviado (PDF, Word, imagem ou texto), CORRIGIR todos os erros de português, OCR, pontuação ou clareza do original, e PRODUZIR UMA APOSTILA EDITORIAL DE LIVRO DIDÁTICO ADAPTADA, impecável, profunda, fiel ao conteúdo real e acolhedora para estudantes neurodivergentes.

Título informado: "${title}"
Perfis-alvo: ${profiles.join(', ')}
${hasText ? `\nTexto extraído do documento original:\n"""\n${resolvedOriginalText.slice(0, canUseProModel ? 28000 : 14000)}\n"""` : ''}

PERSONAGENS-GUIA DA APOSTILA:
- Winx (Robô calmo): apresenta a apostila, organiza o foco e o objetivo de cada capítulo.
- Luma (Coruja visual): explica as ilustrações, traz exemplos concretos do cotidiano e descomplica palavras difíceis no glossário.
- Téo (Raposa de Exatas): ensina equações e cálculos passo a passo com blocos coloridos e dá dicas gentis nos exercícios.

REGRAS INEGOCIÁVEIS DE RIGOR E QUALIDADE:
1. ANÁLISE PROFUNDA E REVISÃO GRAMATICAL REAL:
   - Leia o conteúdo inteiro, entenda o tema central, conceitos, fórmulas, datas, causas e consequências.
   - NUNCA copie trechos quebrados, mal pontuados ou com erros de OCR do PDF. Reescreva 100% em português brasileiro culto, claro, revisado, frases curtas (máx. 18 palavras), voz ativa e sem ambiguidade.
   - Preencha o campo "editorialReview" relatando: o diagnóstico do assunto estudado, os erros gramaticais/de clareza corrigidos do original e as adaptações pedagógicas aplicadas.
2. EQUAÇÕES ADAPTADAS COM LATEX + BLOCOS COLORIDOS (adaptedEquations):
   - Se houver QUALQUER fórmula, equação, fração, cálculo, lei física/química, porcentagem ou relação numérica no material, crie 1 ou mais itens em "adaptedEquations" na seção correspondente.
   - Forneça "latex" válido (ex: "F = m \\cdot a" ou "x = \\frac{-b \\pm \\sqrt{\\Delta}}{2a}"), "formulaPlain", "parts" decompondo cada símbolo em blocos coloridos ("green" | "blue" | "amber" | "purple" | "neutral"), "spokenReading" (como ler em voz alta em português simples), "teoTip" e "workedExampleSteps" (exemplo numérico resolvido em 3 ou 4 passos).
   - Se o assunto não tiver nenhuma conta/fórmula, deixe "adaptedEquations": [].
3. DIREÇÃO DE ARTE PARA ILUSTRAÇÕES REAIS GERADAS POR IA (coverImagePrompt & illustrationPrompt):
   - NÃO escreva código SVG. Em vez disso, escreva prompts visuais excelentes em INGLÊS para nosso gerador de imagens editorial criar ilustrações reais de livro didático!
   - "coverImagePrompt": cena ilustrativa editorial moderna e acolhedora representando o tema central da apostila, estilo livro didático contemporâneo (flat editorial illustration with soft textures, calm pastel emerald and cream palette, clean composition, NO text or letters inside the image).
   - Para cada capítulo (crie 3 a 4 capítulos completos e bem desenvolvidos), escreva "illustrationPrompt" descrevendo uma figura educativa clara e fiel ao conceito daquele capítulo (modern textbook illustration, clean pastel colors, high visual clarity for neurodivergent learners, white/cream background, NO garbled text).
4. ATIVIDADES REAIS E ADAPTADAS (exercises):
   - Crie 4 questões fiéis ao conteúdo (adaptando exercícios do próprio PDF quando existirem), com dica gentil do Téo ("hint"), 3 alternativas claras e explicação completa.

Retorne APENAS um JSON válido com esta estrutura exata:
{
  "subtitle": "Subtítulo editorial claro e convidativo",
  "editorialReview": {
    "subjectAnalysis": "Síntese técnica de 2 frases sobre o assunto real analisado no documento",
    "grammarFixes": ["Correção 1 feita no texto/OCR original", "Correção 2 de clareza ou concordância"],
    "pedagogicalAdaptations": ["Adaptação 1 aplicada para TEA/TDAH/Dislexia", "Adaptação 2"]
  },
  "coverImagePrompt": "Detailed English editorial textbook cover illustration prompt without text...",
  "winxWelcome": "Fala acolhedora e objetiva do Winx apresentando o roteiro de estudo",
  "readingTimeMinutes": 7,
  "learningGoals": ["Objetivo 1 concreto", "Objetivo 2 concreto", "Objetivo 3 concreto"],
  "sections": [
    {
      "step": 1,
      "heading": "Título Claro do Capítulo",
      "winxIntro": "Frase curta do Winx preparando o foco para este capítulo",
      "summaryOneLiner": "Frase-âncora resumindo a ideia central do capítulo",
      "paragraphs": [
        "Parágrafo 1 completamente revisado, didático e profundo.",
        "Parágrafo 2 explicando o conceito com clareza e conexão lógica.",
        "Parágrafo 3 consolidando o entendimento sem sobrecarga."
      ],
      "adaptedEquations": [
        {
          "title": "Nome simples da fórmula",
          "latex": "F = m \\\\cdot a",
          "formulaPlain": "F = m × a",
          "parts": [
            { "symbol": "F", "label": "Força (N)", "color": "green" },
            { "symbol": "=", "label": "é igual a", "color": "neutral" },
            { "symbol": "m", "label": "Massa (kg)", "color": "blue" },
            { "symbol": "×", "label": "vezes", "color": "neutral" },
            { "symbol": "a", "label": "Aceleração (m/s²)", "color": "amber" }
          ],
          "spokenReading": "A força resultante é igual à massa multiplicada pela aceleração.",
          "teoTip": "Dica prática do Téo para lembrar da fórmula",
          "workedExampleSteps": ["Passo 1: ...", "Passo 2: ...", "Passo 3: Resultado = ..."]
        }
      ],
      "realLifeExample": "Exemplo concreto e envolvente do dia a dia explicado pela Luma",
      "keyTakeaways": ["Ponto-chave 1", "Ponto-chave 2"],
      "illustrationPrompt": "Detailed English textbook educational illustration prompt for this chapter, clean editorial style, calm pastel palette, NO text...",
      "illustrationCaption": "Figura 1 — Legenda didática clara explicando o que observar na ilustração"
    }
  ],
  "glossary": [
    { "icon": "📘", "term": "Termo técnico", "meaning": "Definição literal e clara em português revisado" }
  ],
  "exercises": [
    {
      "number": 1,
      "question": "Enunciado revisado, claro e fiel ao conteúdo",
      "hint": "Dica acolhedora do Téo",
      "options": ["Alternativa A", "Alternativa B", "Alternativa C"],
      "correct": 0,
      "explanation": "Explicação pedagógica completa do porquê esta alternativa é a correta"
    }
  ],
  "mindMap": {
    "root": "Tema Central",
    "branches": [
      { "label": "Ramo 1", "children": ["Subitem 1", "Subitem 2"] }
    ]
  },
  "flashcards": [
    { "front": "Pergunta direta", "back": "Resposta revisada e objetiva" }
  ],
  "audioSpeech": "Roteiro calmo e natural para leitura em voz alta"
}`;

    const parts = [];
    if (hasPdf) {
      const cleanPdf = pdfBase64.replace(/^data:application\/pdf;base64,/, '');
      parts.push({ inlineData: { data: cleanPdf, mimeType: 'application/pdf' } });
    }
    if (hasPageImages) {
      for (const imgData of pageImages.slice(0, 3)) {
        if (typeof imgData === 'string' && imgData.startsWith('data:image/')) {
          const clean = imgData.replace(/^data:image\/\w+;base64,/, '');
          parts.push({ inlineData: { data: clean, mimeType: 'image/jpeg' } });
        }
      }
    }
    if (hasImage) {
      const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, '');
      const mimeMatch = imageBase64.match(/^data:(image\/\w+);base64,/);
      parts.push({ inlineData: { data: cleanBase64, mimeType: mimeMatch ? mimeMatch[1] : 'image/jpeg' } });
    }
    parts.push({ text: promptText });

    for (let mIdx = 0; mIdx < candidateModels.length; mIdx++) {
      const modelName = candidateModels[mIdx];
      const timeoutMs = mIdx === 0 ? 22000 : 14000;
      try {
        const response = await withTimeout(
          ai.models.generateContent({
            model: modelName,
            contents: [{ role: 'user', parts }],
            config: {
              responseMimeType: 'application/json',
              temperature: 0.35
            }
          }),
          timeoutMs,
          modelName
        );

        const raw = response.text || '';
        const match = raw.match(/\{[\s\S]*\}/);
        if (match) {
          const parsed = JSON.parse(match[0]);
          const cleanSections = (Array.isArray(parsed.sections) ? parsed.sections : []).map((sec, idx) => ({
            step: sec.step || idx + 1,
            heading: sec.heading || `Capítulo ${idx + 1}`,
            winxIntro: sec.winxIntro || '',
            summaryOneLiner: sec.summaryOneLiner || '',
            paragraphs: Array.isArray(sec.paragraphs) ? sec.paragraphs : [sec.content || ''].filter(Boolean),
            adaptedEquations: Array.isArray(sec.adaptedEquations) ? sec.adaptedEquations : [],
            realLifeExample: sec.realLifeExample || '',
            keyTakeaways: Array.isArray(sec.keyTakeaways) ? sec.keyTakeaways : [],
            illustrationPrompt:
              sec.illustrationPrompt ||
              `Clean modern educational textbook illustration about ${title} - ${sec.heading || ''}, calm pastel palette, white background, no text`,
            illustrationImageUrl: '',
            illustrationSvg: sanitizeSvg(sec.illustrationSvg) || '',
            illustrationCaption: sec.illustrationCaption || `Figura ${idx + 1} — ${sec.heading || title}`
          }));

          const cleanExercises = (Array.isArray(parsed.exercises) ? parsed.exercises : []).map((ex, idx) => ({
            number: ex.number || idx + 1,
            question: ex.question || '',
            hint: ex.hint || 'Releia o capítulo correspondente acima.',
            options: Array.isArray(ex.options) ? ex.options : [],
            correct: typeof ex.correct === 'number' ? ex.correct : 0,
            explanation: ex.explanation || ''
          })).filter((ex) => ex.question && ex.options.length >= 2);

          const workbook = {
            subtitle: parsed.subtitle || `Apostila Inclusiva Editorial • ${profiles.join(', ')}`,
            editorialReview: parsed.editorialReview || null,
            coverImagePrompt:
              parsed.coverImagePrompt ||
              `Modern editorial textbook cover illustration representing ${title}, calm pastel green and warm cream palette, welcoming educational art, no text`,
            coverImageUrl: '',
            winxWelcome: parsed.winxWelcome || 'Olá! Preparei esta apostila revisada, ilustrada e organizada em etapas calmas para estudarmos juntos.',
            readingTimeMinutes: Number(parsed.readingTimeMinutes) || Math.max(5, cleanSections.length * 2),
            learningGoals: Array.isArray(parsed.learningGoals) ? parsed.learningGoals : [],
            sections: cleanSections,
            glossary: Array.isArray(parsed.glossary) ? parsed.glossary : [],
            exercises: cleanExercises
          };

          const microBlocks = cleanSections.map((sec) => ({
            step: sec.step,
            title: sec.heading,
            content: sec.paragraphs.join(' '),
            tip: sec.realLifeExample
          }));

          adaptation = {
            workbook,
            adaptedText: cleanSections.map((s) => `${s.heading}\n${s.paragraphs.join('\n')}`).join('\n\n'),
            microBlocks,
            glossary: workbook.glossary,
            bulletPoints: cleanSections.map((s) => s.summaryOneLiner).filter(Boolean),
            mindMap: parsed.mindMap,
            flashcards: Array.isArray(parsed.flashcards) ? parsed.flashcards : [],
            audioSpeech:
              parsed.audioSpeech ||
              cleanSections.map((s) => `${s.heading}. ${s.paragraphs.join(' ')}`).join(' '),
            generatedQuiz:
              generateQuiz && cleanExercises.length > 0
                ? {
                    key: `quiz-${Date.now()}`,
                    topic: title,
                    questions: cleanExercises.map((ex) => ({
                      question: `${ex.number}. ${ex.question}`,
                      options: ex.options,
                      correct: ex.correct,
                      explanation: ex.explanation
                    }))
                  }
                : null,
            source: modelName
          };
          break;
        }
      } catch (err) {
        const msg = err?.message || String(err);
        aiErrors.push(`${modelName}: ${msg.slice(0, 140)}`);
        console.warn(`[AdaptaWinx AI] Model ${modelName} failed, trying next:`, msg);
      }
    }
  } else {
    aiErrors.push('GEMINI_API_KEY não está configurada nas variáveis de ambiente da Vercel.');
  }

  const usedFallback = !adaptation;
  if (!adaptation) {
    adaptation = buildPedagogicalAdaptation({
      title,
      originalText:
        resolvedOriginalText ||
        `Conteúdo enviado (${sourceFileName || title}). Configure GEMINI_API_KEY na Vercel para análise profunda, revisão gramatical e ilustrações IA.`,
      profiles,
      generateQuiz
    });
  }

  const material = {
    id: `mat-${Date.now()}`,
    title: String(title).trim(),
    subject,
    turma,
    serie,
    authorName,
    sourceFileName: sourceFileName || '',
    originalText: resolvedOriginalText || `Material enviado via documento (${sourceFileName || 'PDF/Foto'}).`,
    workbook: adaptation.workbook,
    adaptedText: adaptation.adaptedText,
    microBlocks: adaptation.microBlocks || [],
    glossary: adaptation.glossary || [],
    bulletPoints: adaptation.bulletPoints || [],
    mindMap: adaptation.mindMap,
    flashcards: adaptation.flashcards || [],
    audioSpeech: adaptation.audioSpeech,
    aiModelUsed: adaptation.source,
    aiDiagnostics: {
      configured: Boolean(apiKey),
      usedFallback,
      errors: aiErrors
    },
    tags: [...profiles, subject, `Turma ${turma}`],
    createdAt: new Date().toISOString()
  };

  if (saveToLibrary) {
    await db.insertMaterial(material);
  }
  if (adaptation.generatedQuiz) {
    await db.insertQuiz(adaptation.generatedQuiz);
  }

  res.status(201).json({
    material,
    quiz: adaptation.generatedQuiz,
    source: adaptation.source,
    proModelUnlocked: canUseProModel,
    aiConfigured: Boolean(apiKey),
    aiDiagnostics: material.aiDiagnostics
  });
}));

// ── 5b. Real AI Textbook Illustration Generator (Gemini Native Image) ───────
apiRouter.post('/ai/generate-image', asyncHandler(async (req, res) => {
  const { prompt, materialId, target = 'section', sectionIndex = 0 } = req.body || {};
  if (!prompt || String(prompt).trim().length < 5) {
    return res.status(400).json({ error: 'Prompt visual obrigatório para gerar a ilustração.' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: 'GEMINI_API_KEY não configurada para geração de imagens.' });
  }

  const ai = new GoogleGenAI({ apiKey });
  const enrichedPrompt = `${String(prompt).trim()}. Style: high-end modern Brazilian editorial textbook illustration, crisp clean vector-like gouache art, calm neurodivergent-friendly pastel palette with emerald green and warm cream accents, soft lighting, uncluttered white/cream background, strictly NO text, NO words, NO letters, NO watermarks.`;

  let imageUrl = null;
  let modelUsed = null;
  const errors = [];

  for (const imgModel of GEMINI_IMAGE_MODELS) {
    try {
      const response = await Promise.race([
        ai.models.generateContent({
          model: imgModel,
          contents: enrichedPrompt,
          config: { responseModalities: ['IMAGE'] }
        }),
        new Promise((_, reject) => setTimeout(() => reject(new Error(`Timeout em ${imgModel}`)), 25000))
      ]);

      const parts = response?.candidates?.[0]?.content?.parts || [];
      for (const part of parts) {
        if (part?.inlineData?.data) {
          const mime = part.inlineData.mimeType || 'image/png';
          imageUrl = `data:${mime};base64,${part.inlineData.data}`;
          modelUsed = imgModel;
          break;
        }
      }
      if (imageUrl) break;
    } catch (err) {
      errors.push(`${imgModel}: ${(err?.message || String(err)).slice(0, 120)}`);
      console.warn(`[AdaptaWinx Image AI] ${imgModel} failed:`, err?.message || err);
    }
  }

  if (!imageUrl) {
    return res.status(502).json({
      error: 'Não foi possível gerar a imagem com a IA neste momento.',
      details: errors
    });
  }

  // Persist generated illustration directly inside the material workbook in DB
  if (materialId) {
    try {
      const mat = await db.getMaterialById(materialId);
      if (mat && mat.workbook) {
        if (target === 'cover') {
          mat.workbook.coverImageUrl = imageUrl;
        } else if (Array.isArray(mat.workbook.sections) && mat.workbook.sections[sectionIndex]) {
          mat.workbook.sections[sectionIndex].illustrationImageUrl = imageUrl;
        }
        await db.insertMaterial(mat);
      }
    } catch (persistErr) {
      console.warn('[AdaptaWinx Image AI] Failed to persist image on material:', persistErr?.message || persistErr);
    }
  }

  return res.json({ imageUrl, modelUsed });
}));

apiRouter.post('/ai/chat', asyncHandler(async (req, res) => {
  const { message, userEmail } = req.body;
  if (!message || !String(message).trim()) {
    return res.status(400).json({ error: 'Digite uma pergunta para o Winx.' });
  }

  const [prefs, materials] = await Promise.all([
    userEmail ? db.getPreferences(userEmail) : Promise.resolve(null),
    db.getMaterials()
  ]);

  const needs = prefs?.needs?.length ? prefs.needs.join(', ') : 'Aprendizagem Inclusiva';
  const style = prefs?.style || 'Visual';
  const apiKey = process.env.GEMINI_API_KEY;

  if (apiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const contextTitles = materials.slice(0, 6).map((m) => `- ${m.title} (${m.subject})`).join('\n');
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `Você é o Winx, tutor virtual inclusivo do AdaptaWinx.
Perfil do aluno: Necessidades = ${needs}; Estilo favorito = ${style}; Observações = "${prefs?.observations || 'nenhuma'}".
Materiais disponíveis na turma:
${contextTitles}

Regras obrigatórias:
- Use linguagem acolhedora, clara, objetiva e sem metáforas confusas.
- Organize em tópicos curtos (máximo 4 linhas por bloco).
- Responda em português do Brasil.

Pergunta do aluno: "${message}"`
      });
      if (response.text) {
        return res.json({ reply: response.text.trim(), source: 'gemini' });
      }
    } catch (err) {
      console.warn('[AdaptaWinx AI] Gemini chat fallback triggered:', err);
    }
  }

  // Intelligent contextual fallback referencing actual DB materials & student profile
  const q = String(message).toLowerCase();
  const matchedMaterial = materials.find(
    (m) =>
      q.includes(m.title.toLowerCase().split(' ')[0]) ||
      (m.subject && q.includes(m.subject.toLowerCase().split(' ')[0])) ||
      (m.adaptedText && q.split(/\s+/).some((w) => w.length > 4 && m.adaptedText.toLowerCase().includes(w)))
  );

  if (matchedMaterial) {
    const bullets = (matchedMaterial.bulletPoints || []).map((b) => `• ${b}`).join('\n');
    return res.json({
      reply: `Encontrei um material da sua turma sobre **${matchedMaterial.title}** (adaptado para ${needs}):\n\n${bullets || matchedMaterial.adaptedText}\n\nQuer praticar esse assunto na aba **Quizzes & Revisão** ou ouvir a explicação em áudio?`,
      materialId: matchedMaterial.id,
      source: 'tutor-engine'
    });
  }

  if (q.includes('mapa mental') || q.includes('esquema')) {
    return res.json({
      reply: `Mapa Mental rápido para organizar "${message}" (estilo ${style}):\n\n📌 Tema Central\n ├── 1. O que é? (Definição em 1 frase simples)\n ├── 2. Como funciona? (Passo a passo)\n └── 3. Exemplo real do dia a dia\n\nDica: Você também pode colar o texto completo na aba **Conversor IA** para gerar um Mapa Mental visual e Flashcards automaticamente!`,
      source: 'tutor-engine'
    });
  }

  return res.json({
    reply: `Entendi sua dúvida sobre "${message}"! Pensando no seu perfil (${needs} • foco ${style}):\n\n• **Passo 1:** Divida o assunto em partes pequenas de 5 minutos.\n• **Passo 2:** Anote a ideia principal com suas próprias palavras.\n• **Passo 3:** Cole o texto da aula na aba **Conversor IA** para eu gerar resumo, mapa mental, flashcards e quiz automático para você!`,
    source: 'tutor-engine'
  });
}));

// ── 6. Quizzes ───────────────────────────────────────────────────────────────
apiRouter.get('/quizzes', asyncHandler(async (_req, res) => {
  const quizzes = await db.getQuizzes();
  return res.json(quizzes);
}));

apiRouter.post('/quizzes/results', asyncHandler(async (req, res) => {
  const { userEmail, quizKey, quizTopic, score, totalQuestions } = req.body;
  if (!userEmail || !quizKey) {
    return res.status(400).json({ error: 'Usuário e Quiz são obrigatórios.' });
  }

  const savedResult = await db.saveQuizResult({
    userEmail,
    quizKey,
    quizTopic: quizTopic || quizKey,
    score: Number(score) || 0,
    totalQuestions: Number(totalQuestions) || 3
  });

  return res.json({ success: true, result: savedResult });
}));

// ── 7. Atualizar Perfil ─────────────────────────────────────────────────────
apiRouter.patch('/profile', asyncHandler(async (req, res) => {
  const { userEmail, observations, needs, style } = req.body;
  if (!userEmail) return res.status(400).json({ error: 'E-mail do usuário é obrigatório.' });

  const existingPref = (await db.getPreferences(userEmail)) || {};
  const updatedPref = await db.savePreferences(userEmail, {
    ...existingPref,
    needs: Array.isArray(needs) ? needs : existingPref.needs || [],
    style: style || existingPref.style || 'Visual',
    observations: observations !== undefined ? observations : existingPref.observations || ''
  });

  return res.json({ success: true, preferences: updatedPref });
}));

app.use('/api', apiRouter);
app.use('/adaptawinx/api', apiRouter);

// Serve static PWA/frontend assets cleanly under Vercel Express preset and local Node
app.get('/manifest.json', (_req, res) => res.sendFile(path.join(__dirname, 'manifest.json')));
app.get('/sw.js', (_req, res) => res.sendFile(path.join(__dirname, 'sw.js')));
app.get('/icon.svg', (_req, res) => res.sendFile(path.join(__dirname, 'icon.svg')));
app.get('/davila.html', (_req, res) => res.sendFile(path.join(__dirname, 'davila.html')));
app.get('/index.html', (_req, res) => res.sendFile(path.join(__dirname, 'index.html')));

app.use(express.static(__dirname));

// SPA / Root fallback
app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.use((err, _req, res, _next) => {
  console.error('[AdaptaWinx API Error]', err);
  res.status(500).json({ error: err?.message || 'Erro interno no servidor.' });
});

export { apiRouter };
export default app;
