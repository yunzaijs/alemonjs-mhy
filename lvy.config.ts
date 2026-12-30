import { readFile } from 'node:fs/promises';
import { defineConfig, definePlugin } from 'lvyjs';
import postcss from 'lvyjs-plugin-postcss';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
const __dirname = dirname(fileURLToPath(import.meta.url));
export default defineConfig({
  plugins:[
    definePlugin({
      name: 'mhy-command-help',
      resolveId(source) {
        if (source === 'virtual:mhy-help') return '\0virtual:mhy-help';
      },
      async load(id) {
        if (id !== '\0virtual:mhy-help') return null;
        const file = join(__dirname, 'README_COMMAND.md');
        this.addWatchFile(file);
        return 'export default ' + JSON.stringify(await readFile(file, 'utf8'));
      }
    }),
    postcss()
  ],
  watch: [
    'src/**/*.{ts,tsx,js,jsx,json,html}'
  ],
  alias: {
    entries: [{ find: '@src', replacement: join(__dirname, 'src') }]
  },
  assets: {
    // 支持图片、字体、文本等静态资源
    filter: /\.(png|jpg|jpeg|gif|svg|webp|ico|yaml|txt|ttf|md)$/
  }
});
