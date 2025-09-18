# Sugerencia de configuración para tsup en la librería slinks

## El problema:
El bundle IIFE actual está teniendo problemas con React porque intenta acceder a `ReactCurrentDispatcher` que no está definido correctamente en el contexto del bundle.

## Solución propuesta para tu tsup.config.ts en la librería:

```typescript
import { defineConfig } from 'tsup';
import fs from 'fs-extra';

export default defineConfig(options => ([{
    entry: ['src/index.ts', 'src/ext/index.ts', 'src/next/index.ts'],
    format: ['cjs', 'esm'],
    dts: true,
    splitting: true,
    sourcemap: true,
    clean: true,
    outDir: 'dist',
    onSuccess: async () => {
        await fs.copy('src/index.css', 'dist/index.css');
    },
    target: ['esnext'],
}, {
    entry: { 'define-slinks-trigger': 'src/wc/define-slinks-trigger.tsx' },
    format: ['iife'],  // Solo IIFE, no ESM para este bundle
    globalName: 'SlinksWebComponent',  // Cambiar a SlinksWebComponent
    splitting: false,
    sourcemap: true,
    minify: false,  // Temporalmente sin minificar para debugging
    clean: false,
    outDir: 'dist',
    target: ['es2019'],
    dts: false,
    // Incluir TODO en el bundle
    noExternal: [/.*/],  // Esto incluirá TODAS las dependencias
    esbuildOptions(options) {
        options.define = {
            'process.env.NODE_ENV': '"production"',
            global: 'window',
        };
        // Importante: configurar el loader para JSX
        options.loader = {
            ...options.loader,
            '.tsx': 'tsx',
            '.jsx': 'jsx',
        };
    },
    // Opción alternativa: usar un plugin para reemplazar imports problemáticos
    esbuildPlugins: [{
        name: 'react-shim',
        setup(build) {
            // Interceptar y corregir imports de React
            build.onResolve({ filter: /^react$/ }, args => {
                return { 
                    path: args.path,
                    namespace: 'react-ns'
                };
            });
            
            build.onLoad({ filter: /.*/, namespace: 'react-ns' }, () => {
                return {
                    contents: `
                        import * as React from 'react';
                        export default React;
                        export * from 'react';
                    `,
                    loader: 'js',
                };
            });
        }
    }]
},]));
```

## Pasos para implementar:

1. **En tu proyecto slinks**, actualiza el `tsup.config.ts` con la configuración sugerida arriba

2. **Recompila la librería**:
   ```bash
   cd ../slinks/packages/slinks
   pnpm build
   ```

3. **Copia el nuevo bundle a Ember**:
   ```bash
   cp dist/define-slinks-trigger.global.js ../../sherry-ember/public/assets/
   ```

4. **Reinicia el servidor de Ember**

## Alternativa si el problema persiste:

Si el problema con React persiste, considera crear un archivo wrapper que inicialice React correctamente:

```javascript
// src/wc/wrapper.js
(function() {
    // Crear un contexto aislado para React
    const React = require('react');
    const ReactDOM = require('react-dom');
    
    // Hacer React disponible globalmente para el Web Component
    window.__REACT_FOR_WC__ = React;
    window.__REACT_DOM_FOR_WC__ = ReactDOM;
    
    // Luego importar tu componente
    require('./define-slinks-trigger.tsx');
})();
```

Y usar este wrapper como entry point en tsup.