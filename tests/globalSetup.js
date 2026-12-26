const { execFileSync } = require('child_process');
const path = require('path');

module.exports = async () => {
  process.env.NODE_ENV = 'test';
  const projectRoot = path.resolve(__dirname, '..');
  const initDb = require(path.join(projectRoot, 'src', 'scripts', 'init-db.js'));
  const { env } = require(path.join(projectRoot, 'src', 'config', 'env.js'));

  await initDb({ targetDbName: env.db.testName });

  const sequelizeCli = require.resolve('sequelize-cli/lib/sequelize');
  execFileSync(process.execPath, [sequelizeCli, 'db:migrate'], {
    cwd: projectRoot,
    env: { ...process.env, NODE_ENV: 'test' },
    stdio: 'pipe',
  });
};
