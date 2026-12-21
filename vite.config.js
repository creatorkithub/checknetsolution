import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const base = process.env.SITE_BASE || '/';

function collectHtmlInputs(dir, out = {}) {
  const skip = new Set(['node_modules', 'dist', 'Backup', '.git', '.github', 'src', 'scripts', 'public']);
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (skip.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectHtmlInputs(full, out);
    } else if (entry.name.endsWith('.html')) {
      const rel = path.relative(__dirname, full).replace(/\\/g, '/');
      const key = rel.replace(/\.html$/, '').replace(/[^a-zA-Z0-9]/g, '_');
      out[key] = resolve(full);
    }
  }
  return out;
}

export default defineConfig({
  base,
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: collectHtmlInputs(__dirname)
    }
  }
});
