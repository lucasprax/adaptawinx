<div align="center">

<img src="./icon.svg" alt="Logo AdaptaWinx" width="96" height="96" />

# AdaptaW★nx

### Plataforma Inteligente de Inclusão Escolar com IA

*Transformando PDFs, documentos Word, textos e fotos de caderno em materiais de estudo calmos, acessíveis e personalizados para estudantes neurodivergentes.*

<br />

![Node.js](https://img.shields.io/badge/Node.js-18+-15803d?style=for-the-badge&logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-4.x-0f5132?style=for-the-badge&logo=express&logoColor=white)
![Google Gemini](https://img.shields.io/badge/Google_Gemini-IA_Generativa-10b981?style=for-the-badge&logo=googlegemini&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-JSON_Fallback-1e6b3a?style=for-the-badge&logo=postgresql&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-Instalável-047857?style=for-the-badge&logo=pwa&logoColor=white)
![Vercel](https://img.shields.io/badge/Deploy-Vercel-111827?style=for-the-badge&logo=vercel&logoColor=white)

<br />

[Sobre o TCC](#-sobre-o-projeto) •
[Neurodivergência](#-pensado-para-cada-jeito-de-aprender) •
[Funcionalidades](#-funcionalidades) •
[Tecnologias](#-tecnologias-utilizadas) •
[Como Executar](#-como-executar-localmente) •
[API](#-endpoints-da-api) •
[Autoras](#-autoras)

</div>

---

## 📖 Sobre o Projeto

O **AdaptaWinx** é uma plataforma web (PWA) desenvolvida como **Trabalho de Conclusão de Curso (TCC)** pelas estudantes **Sofia** e **Dávila**, da **Escola Estadual FAM**, em **Mossoró/RN**.

O projeto nasceu do desejo de tornar o ambiente escolar mais acolhedor, justo e acessível para estudantes neurodivergentes. Com o apoio de **Inteligência Artificial (Google Gemini)** e princípios de design de baixo estresse visual (*Neurodivergent-First Calm Design*), o AdaptaWinx converte materiais didáticos tradicionais — muitas vezes longos, densos e cansativos — em conteúdos claros, estruturados em micro-blocos, interativos e adaptados ao perfil de aprendizagem de cada estudante.

> *"Educação inclusiva de verdade não pede que o estudante se molde ao material — ela adapta o material para que todo estudante possa aprender com autonomia e tranquilidade."*

---

## 🧩 Pensado para Cada Jeito de Aprender

A plataforma permite configurar o perfil de aprendizagem do estudante e personaliza automaticamente a adaptação pedagógica e o conforto visual da interface:

| Perfil | Como o AdaptaWinx ajuda |
| :--- | :--- |
| **🧩 TEA (Autismo)** | Linguagem direta, literal e previsível; organização clara por etapas, exemplos concretos do dia a dia e ambiente visual calmo sem estímulos agressivos. |
| **⚡ TDAH** | Eliminação de blocos gigantes de texto: divisão em **micro-blocos curtos** com checklist interativo, **Modo Foco**, **Leitura Biônica** e quizzes rápidos de revisão. |
| **📖 Dislexia** | Fundo em tom papel creme (baixo brilho), fonte **OpenDyslexic** e **Atkinson Hyperlegible**, **Régua de Leitura Guiada**, filtro **Azul Calmo (Irlen)** e narração em voz alta. |
| **🔢 Discalculia** | Passo a passo claro e visual para conceitos matemáticos, com renderização tipográfica de fórmulas via **KaTeX** e exemplos práticos. |

---

## ✨ Funcionalidades

### 📄 Conversor Inteligente de Materiais Didáticos
Envie arquivos **PDF** (mesmo com várias páginas), documentos **Word (`.docx`)**, **textos colados** ou **fotos do caderno** e receba automaticamente um pacote completo de estudo adaptado:
- **Micro-blocos objetivos** com dicas concretas e checklist de progresso;
- **Glossário simplificado** explicando termos difíceis sem rodeios;
- **Mapa Mental visual** organizando o tema central e suas ramificações;
- **Flashcards interativos 3D** para memorização ativa;
- **Narração em áudio** (síntese de voz no navegador) para ouvir o conteúdo;
- **Ilustrações educativas** geradas por IA / SVG seguro;
- **Quiz automático de revisão** gerado a partir do próprio material;
- **Exportação em PDF (A4)** pronta para imprimir ou compartilhar.

### ♿ Barra Global de Conforto Visual & Acessibilidade
Disponível em todas as telas da plataforma com um clique:
- **👁️ Leitura Biônica** — destaca o início das palavras para ancorar o olhar;
- **🔤 Fonte Dislexia** — alterna para *OpenDyslexic*;
- **📏 Régua Guiada** — linha horizontal que acompanha o cursor durante a leitura;
- **🎯 Modo Foco** — oculta distrações e centraliza a coluna de leitura;
- **🔍 Controle de Fonte (`A+` / `A-`)** — ajuste confortável do tamanho do texto;
- **🩵 Azul Calmo** — filtro suave para redução de fadiga visual (Síndrome de Irlen);
- **🌙 Modo Escuro** e **⚫ Alto Contraste**.

### 🤖 Tutor Winx IA, Quizzes e Área do Professor
- **💬 Tutor Winx IA:** assistente educacional adaptado ao perfil do aluno para tirar dúvidas passo a passo;
- **🎯 Quizzes & Revisão:** perguntas interativas com feedback imediato e registro de desempenho;
- **👩‍🏫 Área do Professor:** publicação e gerenciamento de materiais adaptados por turma e série;
- **📱 PWA Instalável:** funciona no navegador e pode ser instalado no celular ou computador como aplicativo.

---

## 🛠️ Tecnologias Utilizadas

| Camada | Tecnologias |
| :--- | :--- |
| **Frontend & Acessibilidade** | HTML5, CSS3 (*Calm Design System*), JavaScript (ES Modules), PWA (`manifest.json` + Service Worker), Web Speech API, Google Fonts (`Atkinson Hyperlegible`, `Nunito`, `OpenDyslexic`) |
| **Leitura & Exportação no Navegador** | `PDF.js` (extração de PDFs), `Mammoth.js` (leitura de `.docx`), `KaTeX` (fórmulas matemáticas), `html2pdf.js` (download em PDF A4) |
| **Backend & Segurança** | Node.js, Express, CORS, autenticação com hash `scrypt` e tokens assinados com `HMAC-SHA256` |
| **Inteligência Artificial** | SDK oficial `@google/genai` (Google Gemini para texto, chat e ilustrações) + motor pedagógico de fallback offline |
| **Banco de Dados** | PostgreSQL (`pg`) para produção/nuvem + fallback automático em JSON local (`adaptawinx_db.json`) |
| **Deploy** | Vercel Serverless (`vercel.json` + `api/index.js`) ou VPS Linux (`adaptawinx-api.service`) |

---

## 📁 Estrutura do Projeto

```text
adaptawinx/
├── api/
│   └── index.js               # Entry point serverless para deploy na Vercel
├── app.js                     # Aplicação Express, rotas da API, segurança e integração Gemini
├── server.js                  # Servidor HTTP local (porta padrão 3003)
├── db.js                      # Camada de persistência (PostgreSQL + fallback JSON local)
├── adaptawinx_db.json         # Base local inicial com materiais e usuários demo
├── index.html                 # Interface principal completa (Landing, Auth, Dashboard e Conversor)
├── manifest.json              # Manifesto PWA para instalação no celular/desktop
├── sw.js                      # Service Worker do PWA
├── icon.svg                   # Ícone vetorial oficial do AdaptaWinx
├── vercel.json                # Configuração de rotas e funções na Vercel
├── adaptawinx-api.service     # Exemplo de serviço systemd para servidor Linux
└── package.json               # Dependências e scripts do projeto
```

---

## 🚀 Como Executar Localmente

### Pré-requisitos
- [Node.js](https://nodejs.org/) **v18 ou superior**
- *(Opcional)* Uma chave de API do [Google AI Studio (Gemini)](https://aistudio.google.com/) para ativar a geração com IA em tempo real — sem a chave, o projeto continua funcionando normalmente com o **motor pedagógico de fallback**.

### Passo a passo

1. **Clone o repositório**
   ```bash
   git clone https://github.com/lucasprax/adaptawinx.git
   cd adaptawinx
   ```

2. **Instale as dependências**
   ```bash
   npm install
   ```

3. **Configure as variáveis de ambiente (opcional)**
   Crie um arquivo `.env` na raiz do projeto (veja a tabela abaixo). Para testes locais simples, o projeto já funciona imediatamente usando o banco JSON local.

4. **Inicie o servidor**
   ```bash
   npm start
   ```

5. **Acesse no navegador**
   ```text
   http://localhost:3003
   ```

### 🔑 Contas Demo (Prontas para Teste)

| Perfil | E-mail | Senha |
| :--- | :--- | :--- |
| **🎓 Aluno** | `aluno@escola.edu.br` | `123` |
| **👩‍🏫 Professor** | `professor@escola.edu.br` | `123` |

---

## ⚙️ Variáveis de Ambiente

| Variável | Obrigatória? | Descrição |
| :--- | :---: | :--- |
| `PORT` | Não | Porta do servidor local (padrão: `3003`). |
| `GEMINI_API_KEY` | Recomendada | Chave da API do Google Gemini para adaptação inteligente, chat e ilustrações. |
| `DATABASE_URL` | Produção | URL de conexão PostgreSQL (também aceita `POSTGRES_URL`). Sem ela, usa `adaptawinx_db.json` localmente. |
| `AUTH_SECRET` | Recomendada | Chave secreta usada na assinatura HMAC dos tokens de autenticação. |
| `GEMINI_STANDARD_MODEL` | Não | Modelo padrão do Gemini para adaptações e chat. |
| `GEMINI_IMAGE_MODEL` | Não | Modelo do Gemini usado para geração de ilustrações didáticas. |

---

## 🔌 Endpoints da API

| Método | Rota | Descrição |
| :---: | :--- | :--- |
| `GET` | `/api/health` | Verifica o status da API, modo do banco de dados e disponibilidade da IA. |
| `POST` | `/api/auth/register` | Cadastra um novo estudante ou professor. |
| `POST` | `/api/auth/login` | Realiza login e retorna o token autenticado. |
| `GET` | `/api/users/me` | Retorna os dados do usuário autenticado. |
| `GET` | `/api/dashboard` | Carrega estatísticas, preferências e materiais do painel. |
| `POST` | `/api/questionnaire` | Salva o perfil neurodivergente e preferências de estudo. |
| `GET` / `POST` | `/api/materials` | Lista ou salva materiais didáticos adaptados. |
| `DELETE` | `/api/materials/:id` | Remove um material cadastrado. |
| `POST` | `/api/ai/adapt` | Adapta textos/documentos com IA para o perfil neurodivergente selecionado. |
| `POST` | `/api/ai/generate-image` | Gera ilustração didática para acompanhar o conteúdo adaptado. |
| `POST` | `/api/ai/chat` | Conversa com o **Tutor Winx IA**. |
| `GET` | `/api/quizzes` | Lista os quizzes disponíveis para revisão. |
| `POST` | `/api/quizzes/results` | Registra o resultado de um quiz concluído. |
| `PATCH` | `/api/profile` | Atualiza informações de perfil do usuário. |

---

## ☁️ Deploy na Vercel

O repositório já está preparado para deploy direto na **Vercel** através do arquivo [`vercel.json`](./vercel.json):

1. Importe o repositório na Vercel;
2. Configure as variáveis de ambiente (`GEMINI_API_KEY`, `DATABASE_URL` e `AUTH_SECRET`);
3. Faça o deploy — as rotas da API (`/api/*`) e o frontend PWA serão servidos automaticamente.

---

## 👩‍🎓 Autoras

Trabalho de Conclusão de Curso (TCC) desenvolvido com dedicação por:

<div align="center">

| Estudante | Instituição | Cidade |
| :---: | :---: | :---: |
| **Sofia** | Escola Estadual FAM | Mossoró — RN |
| **Dávila** | Escola Estadual FAM | Mossoró — RN |

<br />

---

Feito com 💚 por **Sofia** e **Dávila** • **Escola Estadual FAM — Mossoró/RN**  
*AdaptaWinx — Tecnologia e empatia a serviço da educação inclusiva.*

</div>
