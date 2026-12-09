import 'dotenv/config';
import { createApp } from './app.js';
import { getServerConfig } from './config.js';

const config = getServerConfig();
const app = createApp();

app.listen(config.port, () => {
  console.log(`CodeSaathi AI server listening on http://localhost:${config.port}`);
  console.log(
    `Gemini API key status: ${config.isGeminiConfigured ? 'Configured' : 'NOT CONFIGURED (set GEMINI_API_KEY in .env)'}`
  );
});
