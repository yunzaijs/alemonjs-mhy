import { after } from 'node:test';
import { closeRenderers } from 'jsxp';

after(async () => {
  await closeRenderers();
});
