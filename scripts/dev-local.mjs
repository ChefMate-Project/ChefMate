import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { setup, env, root } from './local/stack.mjs';
import { startNativeServices } from './local/native.mjs';

function lanUrls(port) {
  const urls = [];
  for (const entries of Object.values(os.networkInterfaces())) {
    for (const info of entries || []) {
      if (info.family === 'IPv4' && !info.internal) {
        urls.push(`http://${info.address}:${port}/login`);
      }
    }
  }
  return urls;
}

async function ensureSessionKey() {
  await mkdir(path.join(root, '.local'), { recursive: true });
  const keyPath = path.join(root, '.local/session-key');
  try {
    await writeFile(keyPath, randomBytes(32), { flag: 'wx', mode: 0o600 });
  } catch (err) {
    if (err.code !== 'EEXIST') throw err;
  }
}

const isFirebaseConfigured = Boolean(
  (env.DATABASE_PROVIDER || '').trim().toLowerCase() === 'firebase' ||
    (env.FIREBASE_SERVICE_ACCOUNT_PATH || '').trim() ||
    (env.FIREBASE_PRIVATE_KEY || '').trim() ||
    (env.FIREBASE_SERVICE_ACCOUNT_JSON || '').trim()
);

let cleanup = async () => {};
try {
  const docker = process.argv.includes('--docker'), external = process.argv.includes('--external');
  await ensureSessionKey();

  if (isFirebaseConfigured) {
    console.log('Firebase Firestore configured; skipping local SpacetimeDB/PostgreSQL startup.');
  } else {
    try {
      if (!docker && !external) cleanup = await startNativeServices();
      await setup({ containers: docker });
    } catch (localDbErr) {
      await cleanup();
      cleanup = async () => {};
      console.warn(
        `Local SpacetimeDB/PostgreSQL unavailable (${localDbErr.message}). Falling back to built-in local JSON store (.local/local-store.json).`
      );
    }
  }

  if (!process.argv.includes('--setup-only')) {
    const command = process.argv.includes('--production') ? 'start' : 'dev';
    const host = process.env.LOCAL_APP_HOST || '0.0.0.0';
    const mobileUrls = lanUrls(env.PORT);
    console.log(`ChefMate desktop URL: http://127.0.0.1:${env.PORT}/login`);
    if (mobileUrls.length) {
      console.log(`ChefMate mobile Wi-Fi URL(s): ${mobileUrls.join(', ')}`);
    }
    const child = spawn(
      process.execPath,
      [path.join(root, 'node_modules/next/dist/bin/next'), command, '--hostname', host, '-p', env.PORT],
      { cwd: root, env, stdio: 'inherit', windowsHide: true }
    );
    const stop = async () => { child.kill(); await cleanup(); };
    process.on('SIGINT', stop);
    process.on('SIGTERM', stop);
    child.on('exit', async code => { await cleanup(); process.exitCode = code || 0; });
  } else {
    await cleanup();
  }
} catch (error) {
  await cleanup();
  console.error(`Local startup failed: ${error.message}`);
  process.exitCode = 1;
}
