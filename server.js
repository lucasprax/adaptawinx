import app from './app.js';
import { initDb } from './db.js';

const PORT = process.env.PORT || 3003;

initDb()
  .catch((err) => console.error('Erro ao inicializar banco AdaptaWinx:', err))
  .finally(() => {
    app.listen(PORT, () => {
      console.log(`\n==================================================`);
      console.log(` 🚀 AdaptaWinx Server rodando na porta ${PORT}!`);
      console.log(` ➜ Local: http://localhost:${PORT}`);
      console.log(`==================================================\n`);
    });
  });
