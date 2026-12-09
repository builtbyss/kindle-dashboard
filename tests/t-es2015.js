(function () { let a = 1; const b = () => a + 1; class C { m() { return `${b()}`; } } window.__es2015 = new C().m() === '2'; })();
