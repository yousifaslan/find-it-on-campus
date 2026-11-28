import { createApp } from './src/app.js';

const PORT = Number(process.env.PORT) || 3000;
const { app } = createApp({ dbPath: process.env.DB_PATH || 'data.db' });
app.listen(PORT, () => console.log(`Find It On Campus running at http://localhost:${PORT}`));
