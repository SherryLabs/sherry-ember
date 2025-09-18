// Polyfill completo para process y Buffer en el navegador
(function() {
  if (typeof window !== 'undefined') {
    // Polyfill para process
    if (!window.process) {
      window.process = {
        env: {
          NODE_ENV: 'development'
        },
        version: 'v16.0.0',
        versions: {
          node: '16.0.0'
        },
        browser: true,
        nextTick: function(fn, ...args) {
          if (typeof queueMicrotask === 'function') {
            queueMicrotask(() => fn(...args));
          } else {
            setTimeout(() => fn(...args), 0);
          }
        },
        platform: 'browser',
        argv: [],
        cwd: function() { return '/'; },
        chdir: function() {},
        umask: function() { return 0; }
      };
      console.log('✅ Process polyfill cargado');
    }
    
    // Polyfill básico para Buffer si no existe
    if (!window.Buffer) {
      window.Buffer = {
        isBuffer: function() { return false; },
        from: function(data) { 
          if (typeof data === 'string') {
            return new TextEncoder().encode(data);
          }
          return data;
        },
        alloc: function(size) { return new Uint8Array(size); },
        allocUnsafe: function(size) { return new Uint8Array(size); }
      };
      console.log('✅ Buffer polyfill básico cargado');
    }
    
    // Polyfill para global
    if (!window.global) {
      window.global = window;
    }
  }
})();