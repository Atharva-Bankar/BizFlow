// Intentionally never load .env, accept a URI, or clear an existing collection.
const { MongoMemoryReplSet } = require('mongodb-memory-server-core');
const { randomBytes } = require('node:crypto');
const mongoose = require('mongoose');

async function start(password, port = 0) {
  if (!password || password.length < 12) throw new Error('Set DEMO_PASSWORD (at least 12 characters)');
  if (mongoose.connection.readyState !== 0) throw new Error('Database already connected');
  process.env.JWT_SECRET = randomBytes(48).toString('hex');
  process.env.SERVE_UI = 'true';
  process.env.GOOGLE_CLIENT_ID = '';
  const db = await MongoMemoryReplSet.create({ replSet: { count: 1, ip: '127.0.0.1' } });
  let server;
  async function close() {
    if (server?.listening) {
      server.closeAllConnections();
      await new Promise(resolve => server.close(resolve));
    }
    await mongoose.disconnect();
    await db.stop();
  }
  try {
    await mongoose.connect(db.getUri('fictional'));
    server = require('./server');
    await Promise.all(Object.values(mongoose.models).map(model => model.init()));
    const data = await require('./seed')(password);
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(port, '127.0.0.1', resolve);
    });
    return { server, data, base: `http://127.0.0.1:${server.address().port}`, close };
  } catch (error) {
    await close();
    throw error;
  }
}

module.exports = start;
if (require.main === module) {
  start(process.env.DEMO_PASSWORD, Number(process.env.PORT || 5000)).then(({base,close}) => {
    console.log(`Disposable demo: ${base} — press Ctrl+C to stop`);
    process.once('SIGINT', close);
    process.once('SIGTERM', close);
  }).catch(() => {
    console.error('Demo unavailable. Check DEMO_PASSWORD, port and local MongoDB binary access.');
    process.exitCode = 1;
  });
}
