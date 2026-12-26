const { execFileSync } = require('child_process');
const path = require('path');
const initDatabase = require('./init-db');

async function runSetup() {
  const projectRoot = path.resolve(__dirname, '..', '..');
  const useTest = process.argv.includes('--test') || process.env.NODE_ENV === 'test';
  const childEnv = {
    ...process.env,
    NODE_ENV: useTest ? 'test' : process.env.NODE_ENV || 'development',
  };

  await initDatabase();

  const sequelizeCli = require.resolve('sequelize-cli/lib/sequelize');

  console.log('[db:setup] Running migrations...');
  execFileSync(process.execPath, [sequelizeCli, 'db:migrate'], {
    cwd: projectRoot,
    env: childEnv,
    stdio: 'inherit',
  });

  if (!useTest) {
    console.log('[db:setup] Running seeders...');
    execFileSync(process.execPath, [sequelizeCli, 'db:seed:all'], {
      cwd: projectRoot,
      env: childEnv,
      stdio: 'inherit',
    });
  }

  console.log('[db:setup] Complete.');
}

runSetup().catch((err) => {
  console.error('[db:setup] Failed:', err.message);
  process.exit(1);
});
