const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const serverDir = path.join(__dirname, '..');
const templatePath = path.join(serverDir, 'prisma', 'schema.template.prisma');
const schemaPath = path.join(serverDir, 'prisma', 'schema.prisma');

const databaseUrl = process.env.DATABASE_URL || 'file:./dev.db';
const isPostgres = databaseUrl.startsWith('postgres://') || databaseUrl.startsWith('postgresql://');
const provider = isPostgres ? 'postgresql' : 'sqlite';

console.log(`[ReliefHub DB Prep] Target provider: ${provider}`);
console.log(`[ReliefHub DB Prep] Database URL: ${isPostgres ? databaseUrl.replace(/:[^:]*@/, ':****@') : databaseUrl}`);

if (!fs.existsSync(templatePath)) {
  console.error(`[ReliefHub DB Prep] Error: Template file not found at ${templatePath}`);
  process.exit(1);
}

const templateContent = fs.readFileSync(templatePath, 'utf8');
const finalSchema = templateContent.replace('__PROVIDER__', provider);

fs.writeFileSync(schemaPath, finalSchema, 'utf8');
console.log(`[ReliefHub DB Prep] Generated ${schemaPath} with provider="${provider}"`);

// Run prisma generate and db push
try {
  console.log('[ReliefHub DB Prep] Generating Prisma Client...');
  execSync('npx prisma generate', {
    cwd: serverDir,
    stdio: 'inherit',
    env: { ...process.env, DATABASE_URL: databaseUrl }
  });

  console.log('[ReliefHub DB Prep] Synchronizing database schema (prisma db push)...');
  execSync('npx prisma db push --skip-generate', {
    cwd: serverDir,
    stdio: 'inherit',
    env: { ...process.env, DATABASE_URL: databaseUrl }
  });

  console.log('[ReliefHub DB Prep] Database successfully configured and synchronized!');
} catch (error) {
  console.error('[ReliefHub DB Prep] Migration failed:', error.message);
  process.exit(1);
}
