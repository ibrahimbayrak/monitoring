// Single-file build for GitHub Pages: `npm run build:static` writes
// github-pages/index.html, which needs no server, database or other file.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { publicDataset } from './src/public-data.ts';

const root = resolve(import.meta.dirname, '..');
const here = (p: string) => `${root}/${p}`;

// Small source changes the page needs; each must still match, or the build stops.
const CHANGES: { file: string; from: string; to: string }[] = [
  ...['/src/pages/Login.tsx', '/src/components/AppHeader.tsx'].map((file) => ({ file, from: '`${import.meta.env.BASE_URL}brand/ret-logo.png`', to: '__RET_LOGO__' })),
  // The mockup: New Project opens filled in, the Kobo form too, and a sample
  // Excel file sits next to the upload button.
  { file: '/src/pages/NewProject.tsx', from: 'useState(EMPTY_PROFILE)', to: 'useState(() => (globalThis as any).__mockProfile(EMPTY_PROFILE))' },
  { file: '/src/pages/Integrations.tsx', from: "const [name, setName] = useState('');", to: "const [name, setName] = useState(() => (globalThis as any).__mockText('RET Örnek Hesap'));" },
  { file: '/src/pages/Integrations.tsx', from: "const [token, setToken] = useState('');", to: "const [token, setToken] = useState(() => (globalThis as any).__mockText('ornek-token-0000'));" },
  { file: '/src/excel/ExcelUpload.tsx', from: '<Button variant="outlined" startIcon={<UploadFileRounded />}', to: '<SampleExcelButton onFile={onFile} />\n      <Button variant="outlined" startIcon={<UploadFileRounded />}' },
  { file: '/src/excel/ExcelUpload.tsx', from: '<DialogTitle id="excel-upload-title">', to: '<DialogTitle id="excel-upload-title">{wizard && <WizardHint />}' },
  // Visitors can open the sample stories in full.
  { file: '/src/meal/Narratives.tsx', from: "t('Narrative yazmak ve düzenlemek için giriş yapın.')", to: '((globalThis as any).__storyNote() as string)' },
  { file: '/src/meal/Narratives.tsx', from: '{user ? (\n              <Box component="img"', to: '{imageSrc ? (\n              <Box component="img"' },
  { file: '/src/meal/api.ts', from: '`${import.meta.env.BASE_URL}api/images/${id}`', to: '(globalThis as any).__mockImage(id) as string' },
  { file: '/src/excel/ExcelUpload.tsx', from: "import UploadFileRounded", to: "import SampleExcelButton from '../../github-pages/src/SampleExcelButton.tsx';\nimport WizardHint from '../../github-pages/src/WizardHint.tsx';\nimport UploadFileRounded" },
];

function patches(): Plugin {
  return {
    name: 'static-patches',
    enforce: 'pre',
    transform(code, id) {
      const list = CHANGES.filter((c) => id.split('?')[0] === root + c.file);
      if (!list.length) return null;
      for (const c of list) {
        if (!code.includes(c.from)) this.error(`${c.file}: expected code not found; update github-pages/vite.config.ts`);
        code = code.replace(c.from, c.to);
      }
      return { code, map: null };
    },
  };
}

// Puts the script and the data into index.html.
function singleFile(): Plugin {
  return {
    name: 'single-file',
    enforce: 'post',
    // After Vite's own last pass over the script.
    generateBundle: { order: 'post', handler(_, bundle) {
      const html = bundle['index.html'];
      const chunks = Object.values(bundle).filter((f) => f.type === 'chunk');
      if (html?.type !== 'asset' || chunks.length !== 1) this.error(`expected one HTML file and one script, got ${chunks.length} scripts`);
      const css = Object.values(bundle).flatMap((f) => (f.type === 'asset' && f.fileName.endsWith('.css') ? [String(f.source)] : []));
      const js = chunks[0].code.replace(/<\/(script)/gi, '<\\/$1').replaceAll('<!--', '\\x3C!--');
      const data = JSON.stringify(publicDataset(JSON.parse(readFileSync(here('public/data/lie-language.json'), 'utf8')))).replaceAll('<', '\\u003c');
      const parts = [
        ...css.map((c) => `<style>${c}</style>`),
        `<script type="application/json" id="lie-language">${data}</script>`,
        `<script type="module">${js}</script>`,
      ].join('\n');
      const page = String(html.source)
        .replace(/\s*<script type="module"[^>]*><\/script>/g, '')
        .replace(/\s*<link rel="(?:stylesheet|modulepreload)"[^>]*href="\.\/[^>]*>/g, '')
        .replace('</body>', () => `${parts}\n</body>`);
      for (const name of Object.keys(bundle)) if (name !== 'index.html') delete bundle[name];
      html.source = page;
    } },
  };
}

export default defineConfig({
  root: here('github-pages/src'),
  mode: 'static',
  base: './',
  publicDir: false,
  plugins: [patches(), react(), singleFile()],
  define: {
    __ASSISTANT_ENDPOINT__: 'null',
    __RET_LOGO__: JSON.stringify(`data:image/png;base64,${readFileSync(here('public/brand/ret-logo.png')).toString('base64')}`),
  },
  resolve: { alias: { 'node:crypto': here('github-pages/src/no-crypto.ts') } },
  build: {
    outDir: here('github-pages'),
    // The source sits in the same folder.
    emptyOutDir: false,
    modulePreload: false,
    chunkSizeWarningLimit: 20_000,
    rolldownOptions: { output: { codeSplitting: false } },
  },
});
