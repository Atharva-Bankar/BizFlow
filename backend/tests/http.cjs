const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const start = require('../local.cjs');

module.exports = async function scenario(t) {
  const password = randomBytes(24).toString('hex');
  const app = await start(password);
  t.after(app.close);
  async function api(path, token, body, status = 200, method = body ? 'POST' : 'GET') {
    const res = await fetch(app.base + '/api' + path, {
      method, body: JSON.stringify(body),
      headers: { 'Content-Type':'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    });
    assert.equal(res.status, status, `${method} ${path}: ${res.status}, expected ${status}`);
    if (res.headers.get('content-type')?.includes('application/pdf')) {
      const pdf = Buffer.from(await res.arrayBuffer());
      assert.equal(pdf.toString('ascii',0,5), '%PDF-');
      return pdf;
    }
    return res.json();
  }
  const login = async role => (await api('/auth/login', null, { email:role+'@example.test', password })).token;
  return { ...app, api, login, password };
};
