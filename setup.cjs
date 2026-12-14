// Windows development bootstrap. Requires only Node's built-in modules.
'use strict';
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const readline = require('node:readline');
const { Writable } = require('node:stream');
const ui = path.join(__dirname, 'picto-ims-frontend');
const project = path.join(__dirname, 'PictoIMS.API', 'PictoIMS.API.csproj');
const files = process.env.ProgramFiles || 'C:\\Program Files';

function execute(file, args, options = {}) {
  const result = spawnSync(file, args, {
    cwd: __dirname, encoding: 'utf8', stdio: 'inherit', ...options
  });
  if (result.error || result.status !== 0) {
    throw new Error(path.basename(file) + ' failed. ' + (result.error?.message || 'Check the output above.'));
  }
  return result.stdout?.trim();
}

function install(id, interactive = false) {
  console.log('Installing ' + id + ' with WinGet.');
  execute('winget.exe', ['install', '--exact', '--id', id, '--source', 'winget',
    ...(interactive ? ['--interactive'] : [])]);
}

function findPsql() {
  const dir = path.join(files, 'PostgreSQL');
  if (fs.existsSync(dir)) {
    const versions = fs.readdirSync(dir).filter(v => /^\d+$/.test(v) && +v >= 17);
    for (const v of versions.sort((a,b) => b-a)) {
      const exe = path.join(dir, v, 'bin', 'psql.exe');
      if (fs.existsSync(exe)) return exe;
    }
  }
  const check = spawnSync('psql.exe', ['--version'], { encoding: 'utf8' });
  if (Number(check.stdout?.match(/(\d+)\./)?.[1]) >= 17) return 'psql.exe';
}

function ensureTools() {
  const [major, minor] = process.versions.node.split('.').map(Number);
  if (!(major === 24 || major === 22 && minor >= 12 || major === 20 && minor >= 19)) {
    throw new Error('Angular 20 needs Node 20.19+, 22.12+ or 24.x. Install Node 24 and rerun setup.');
  }
  const hasSdk = () => /^9\.0\./m.test(spawnSync('dotnet.exe', ['--list-sdks'], { encoding:'utf8' }).stdout || '');
  if (!hasSdk()) {
    install('Microsoft.DotNet.SDK.9');
    process.env.PATH = path.join(files, 'dotnet') + ';' + process.env.PATH;
    if (!hasSdk()) throw new Error('Open a new terminal with the .NET 9 SDK on PATH and rerun setup.');
  }
  if (!findPsql()) {
    console.log('Install the PostgreSQL server and command line tools. Keep the postgres password handy.');
    install('PostgreSQL.PostgreSQL.17', true);
  }
  if (!findPsql()) throw new Error('Add the PostgreSQL 17+ bin folder to PATH and rerun setup.');
}

function restore() {
  console.log('Restoring Angular and the project-local CLI...');
  const action = fs.existsSync(path.join(ui, 'package-lock.json')) ? 'ci' : 'install';
  execute('cmd.exe', ['/d', '/c', 'npm.cmd', action, '--include=dev'], { cwd:ui });
  console.log('Restoring and building the API...');
  execute('dotnet.exe', ['restore', project]);
  execute('dotnet.exe', ['build', project, '--no-restore']);
}

async function askHidden(prompt) {
  if (!process.stdin.isTTY) throw new Error('Use an interactive terminal for password entry.');
  const muted = new Writable({ write(chunk, encoding, done) { done(); } });
  const terminal = readline.createInterface({input: process.stdin, output: muted, terminal: true});
  process.stdout.write(prompt);
  try {
    return await new Promise((resolve, reject) => {
      terminal.once('SIGINT', () => reject(new Error('Cancelled.')));
      terminal.once('close', () => reject(new Error('Input closed.')));
      terminal.question('', resolve);
    });
  } finally {
    terminal.close();
    process.stdout.write('\n');
  }
}

function schema() {
  // The historical pg_dump includes accounts, business records and sequence values.
  const source = fs.readFileSync(path.join(__dirname, 'pictodb.sql'), 'latin1');
  const sql = source.replace(/^COPY [^\n]+ FROM stdin;\r?\n[\s\S]*?^\\\.\r?$/gm, '')
    .replace(/^SELECT pg_catalog.setval\([^\n]+/gm, '')
    .replace("SET client_encoding = 'WIN1252'", "SET client_encoding = 'UTF8'");
  if (/^\s*(COPY |INSERT INTO |UPDATE |DELETE FROM |DROP |\\)/im.test(sql) ||
      !sql.includes('CREATE TABLE public.users (')) {
    throw new Error('Unexpected dump format. Review pictodb.sql before initializing a database.');
  }
  return sql;
}

async function initialize(psql, db, port, password, getAdminPassword) {
  if (!/^[a-z][a-z0-9_]{0,62}$/.test(db) || !/^\d{1,5}$/.test(port) || +port < 1 || +port > 65535) {
    throw new Error('Invalid database name or port.');
  }
  function query(database, sql, sensitive = false) {
    return execute(psql, ['-X','-qAt','-w','-h','127.0.0.1','-U','postgres','-p',port,
      '-v','ON_ERROR_STOP=1','-d',database], {
      input:sql + '\n', env:{...process.env, PGPASSWORD:password, PGCLIENTENCODING:'UTF8'},
      stdio:['pipe','pipe',sensitive ? 'pipe' : 'inherit']
    });
  }
  const version = query('postgres','SHOW server_version_num;');
  if (+version < 170000) throw new Error('This dump needs PostgreSQL 17 or newer.');
  console.log('Connected to PostgreSQL ' + query('postgres','SHOW server_version;'));
  const exists = query('postgres',"SELECT 1 FROM pg_database WHERE datname='" + db + "';");
  if (exists) {
    const tables = query(db,"SELECT tablename FROM pg_tables WHERE schemaname='public';").split(/\r?\n/).filter(Boolean);
    if (tables.length) {
      const names = ['users','picto_inventory','picto_archive','requisition_forms','requisition_archive'];
      if (!names.every(name => tables.includes(name))) throw new Error('Existing database has an unfamiliar or incomplete schema. No changes made.');
      console.log('Existing PICTO database detected. Keeping all accounts and records.');
      return;
    }
  }
  const ddl = schema();
  const admin = await getAdminPassword();
  if (admin.length < 12 || Buffer.byteLength(admin) > 72) {
    throw new Error('Choose at least 12 characters and at most 72 UTF-8 bytes for the admin password.');
  }
  if (!exists) query('postgres','CREATE DATABASE "' + db + '" ENCODING \'UTF8\' TEMPLATE template0;');
  // Send the password as data on stdin. Only its bcrypt hash is stored in the database.
  const hex = Buffer.from(admin).toString('hex');
  try {
    query(db, 'BEGIN;\n' + ddl + '\n' +
      "INSERT INTO public.users(username,password_hash,full_name,role) VALUES ('admin'," +
      "public.crypt(convert_from(decode('" + hex + "','hex'),'UTF8'),public.gen_salt('bf',12)),'Administrator','Admin');\nCOMMIT;", true);
  } catch {
    throw new Error('Schema or admin creation failed. Check pgcrypto availability and database permissions. The initialization transaction was rolled back.');
  }
  console.log('Created a clean inventory and the admin account.');
}

async function main() {
  if (process.argv.slice(2).some(a => a !== '--database-only')) throw new Error('Usage: setup.bat [--database-only]');
  ensureTools();
  if (!process.argv.includes('--database-only')) restore();
  const port = process.env.PGPORT || '5432';
  const password = process.env.PGPASSWORD || await askHidden('Local PostgreSQL password for postgres: ');
  await initialize(findPsql(), 'pictodb', port, password, async () => {
    const value = await askHidden('New PICTO admin password (12+ characters): ');
    if (value !== await askHidden('Confirm admin password: ')) throw new Error('Passwords did not match.');
    return value;
  });
  const connection = 'Host=127.0.0.1;Port=' + port + ';Database=pictodb;Username=postgres;Password="' +
    password.replaceAll('"','""') + '"';
  execute('dotnet.exe', ['user-secrets','set','--project',project], {
    input:JSON.stringify({ConnectionStrings:{DefaultConnection:connection}}),
    stdio:['pipe','inherit','inherit']
  });
  console.log('Setup complete. Run these in separate terminals from the repository root:');
  console.log('  dotnet run --project PictoIMS.API --launch-profile http');
  console.log('  npm --prefix picto-ims-frontend start');
  console.log('Open http://localhost:4200');
}
if (require.main === module) main().catch(error => { console.error(error.message); process.exitCode = 1; });
module.exports = { initialize, findPsql, ensureTools };
