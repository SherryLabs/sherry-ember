'use strict';

const EmberApp = require('ember-cli/lib/broccoli/ember-app');

module.exports = function (defaults) {
  const app = new EmberApp(defaults, {
    emberData: {
      deprecations: {
        DEPRECATE_STORE_EXTENDS_EMBER_OBJECT: false,
      },
    },
    'ember-cli-babel': { enableTypeScriptTransform: true },
    autoImport: {
      forbidEval: true,
      webpack: {
        node: {
          global: true,
          __dirname: true,
          __filename: true
        },
        resolve: {
          fallback: {
            "process": require.resolve("process/browser.js"),
            "buffer": require.resolve("buffer/"),
            "stream": require.resolve("stream-browserify"),
            "util": require.resolve("util/"),
            "events": require.resolve("events/"),
            "crypto": false
          }
        }
      }
    }
  });

  app.import('node_modules/@sherrylinks/slinks/dist/index.css');
  return app.toTree();
};
