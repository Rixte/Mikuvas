(() => {
  'use strict';

  const root = (globalThis.HextechCanvas = globalThis.HextechCanvas || {});
  const raw = typeof globalThis.browser !== 'undefined' ? globalThis.browser : globalThis.chrome;

  /**
   * Wrap a Chrome callback-style or Promise-returning API method into a uniform Promise.
   */
  function callApi(namespace, method, ...args) {
    if (!namespace || typeof namespace[method] !== 'function') {
      return Promise.reject(new Error(`Extension API unavailable: ${method}`));
    }
    try {
      const result = namespace[method](...args);
      if (result && typeof result.then === 'function') {
        return result;
      }
      return new Promise((resolve, reject) => {
        namespace[method](...args, (res) => {
          const err = raw?.runtime?.lastError;
          if (err) reject(new Error(err.message || String(err)));
          else resolve(res);
        });
      });
    } catch (err) {
      return Promise.reject(err);
    }
  }

  const api = {
    raw,
    isFirefox: typeof globalThis.browser !== 'undefined' && typeof globalThis.browser.runtime?.getBrowserInfo === 'function',

    storage: {
      get(keys) {
        return callApi(raw?.storage?.local, 'get', keys);
      },
      set(items) {
        return callApi(raw?.storage?.local, 'set', items);
      },
      remove(keys) {
        return callApi(raw?.storage?.local, 'remove', keys);
      },
      onChanged: raw?.storage?.onChanged || null
    },

    runtime: {
      sendMessage(message) {
        return callApi(raw?.runtime, 'sendMessage', message);
      },
      onMessage: raw?.runtime?.onMessage || null,
      onInstalled: raw?.runtime?.onInstalled || null,
      onStartup: raw?.runtime?.onStartup || null,
      getURL(path) {
        return raw?.runtime?.getURL ? raw.runtime.getURL(path) : path;
      }
    },

    tabs: {
      query(queryInfo) {
        return callApi(raw?.tabs, 'query', queryInfo);
      },
      sendMessage(tabId, message) {
        return callApi(raw?.tabs, 'sendMessage', tabId, message);
      }
    },

    permissions: {
      contains(perms) {
        return callApi(raw?.permissions, 'contains', perms);
      },
      request(perms) {
        return callApi(raw?.permissions, 'request', perms);
      },
      remove(perms) {
        return callApi(raw?.permissions, 'remove', perms);
      }
    },

    scripting: {
      registerContentScripts(scripts) {
        return callApi(raw?.scripting, 'registerContentScripts', scripts);
      },
      unregisterContentScripts(filter) {
        return callApi(raw?.scripting, 'unregisterContentScripts', filter);
      },
      getRegisteredContentScripts(filter) {
        return callApi(raw?.scripting, 'getRegisteredContentScripts', filter);
      },
      executeScript(injection) {
        return callApi(raw?.scripting, 'executeScript', injection);
      },
      insertCSS(injection) {
        return callApi(raw?.scripting, 'insertCSS', injection);
      }
    }
  };

  root.api = api;
})();
