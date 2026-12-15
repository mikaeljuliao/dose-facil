import { createApp } from './app.js';

const app = createApp();
const port = Number(process.env.API_PORT || 4000);

app.listen(port, '0.0.0.0', () => {
  console.log(`DoseFácil API ouvindo em http://localhost:${port}`);
});
