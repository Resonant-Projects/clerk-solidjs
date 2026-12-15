import { transform } from '@solidjs/compiler';
import { readFile } from 'node:fs/promises';
import { defineConfig } from 'tsup';
import thisPackage from './package.json' with { type: 'json' };

const components = {
  index: 'src/index.tsx',
  start: 'src/start/index.tsx',
  legacy: 'src/legacy.tsx',
  experimental: 'src/experimental.tsx',
  internal: 'src/internal.tsx'
};
const utilities = {
  'errors/index': 'src/errors.ts',
  'server/index': 'src/server/index.ts',
  'start/server/index': 'src/start/server/index.ts',
  'start/server/browser/index': 'src/start/server/browser.ts',
  'webhooks/index': 'src/webhooks.ts'
};

export default defineConfig((config) =>
  [false, true].flatMap((jsx) =>
    (['index', 'dev', 'server'] as const).map((variant) => {
      const main = !jsx && variant === 'index';
      const ssr = variant === 'server';
      const dev = !!config.watch || variant === 'dev';

      return {
        entry: {
          ...Object.fromEntries(
            Object.entries(components).map(([name, entry]) => [
              `${name}/${variant}`,
              entry
            ])
          ),
          ...(main ? utilities : {})
        },
        format: 'esm',
        target: 'esnext',
        platform: ssr ? 'node' : 'browser',
        clean: main && !config.watch,
        dts: main ? { resolve: false } : false,
        splitting: true,
        external: Object.keys(thisPackage.peerDependencies),
        define: {
          PACKAGE_NAME: JSON.stringify(thisPackage.name),
          PACKAGE_VERSION: JSON.stringify(thisPackage.version),
          __DEV__: String(dev),
          'process.env.NODE_ENV': JSON.stringify(
            dev ? 'development' : 'production'
          )
        },
        outExtension: () => ({ js: jsx ? '.jsx' : '.js' }),
        esbuildOptions(options) {
          options.jsx = 'preserve';
          options.chunkNames = 'chunk/[hash]';
        },
        esbuildPlugins: jsx
          ? []
          : [
              {
                name: 'solid',
                setup(build) {
                  build.onLoad({ filter: /\.[jt]sx$/ }, async ({ path }) => ({
                    contents: transform(await readFile(path, 'utf8'), {
                      filename: path,
                      generate: ssr ? 'ssr' : 'dom',
                      hydratable: true,
                      dev
                    }).code,
                    loader: path.endsWith('.tsx') ? 'ts' : 'js'
                  }));
                }
              }
            ],
        ...(main && config.env?.publish
          ? { onSuccess: 'pnpm run publish:local' }
          : {})
      };
    })
  )
);
