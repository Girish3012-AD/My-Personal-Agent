import { registerHooks } from 'module';
import * as esbuild from 'esbuild';
import fs from 'fs';
import { fileURLToPath } from 'url';

registerHooks({
  load(url, context, nextLoad) {
    if (url.endsWith('.tsx')) {
      const filePath = fileURLToPath(url);
      const source = fs.readFileSync(filePath, 'utf8');
      const transformed = esbuild.transformSync(source, {
        loader: 'tsx',
        format: 'esm',
        sourcemap: 'inline',
        sourcefile: filePath
      });
      return {
        format: 'module',
        shortCircuit: true,
        source: transformed.code
      };
    }
    return nextLoad(url, context);
  }
});
