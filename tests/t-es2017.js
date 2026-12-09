(function () { async function f() { return await Promise.resolve(1); } window.__es2017 = typeof f === 'function'; })();
