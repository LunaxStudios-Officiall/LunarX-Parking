(function (global) {
  'use strict';
  const LX = global.LX;
  const S = LX.storage = {};
  S.read = function (key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw == null || raw === '') return fallback;
      return JSON.parse(raw);
    } catch (error) {
      console.warn('[LunarX] Falha ao ler', key, error);
      return fallback;
    }
  };
  S.write = function (key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (error) { console.error('[LunarX] Falha ao salvar', key, error); return false; }
  };
  S.remove = function (key) { try { localStorage.removeItem(key); } catch (_) {} };

})(window);
