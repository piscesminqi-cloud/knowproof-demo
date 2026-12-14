const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { tmpdir } = require('node:os');
const { dirname, join } = require('node:path');
const { spawnSync } = require('node:child_process');

const root = join(__dirname, '..');
const pages = ['index.html', '小证动作演示.html', '新旧版对比.html'];
const expected = new Set([...pages, 'assets/atlas.webp', 'assets/atlas-portrait.webp']);
for (const page of pages) {
  const html = fs.readFileSync(join(root, page), 'utf8');
  for (const [, ref] of html.matchAll(/(?:src|href)="([^"#?]+)/g)) expected.add(ref);
}
for (const step of ['01-home', '02-lesson', '03-rapid', '04-result', '05-path', '06-loop', '07-report']) {
  expected.add('体验记录/' + step + '-before.jpg');
  expected.add('体验记录/' + (step === '01-home' ? '13-atlas.jpg' : step + '-after.jpg'));
}

function fixture(t) {
  const dir = fs.mkdtempSync(join(tmpdir(), 'knowproof-site-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  for (const file of ['scripts/build-site.mjs', ...expected]) {
    fs.mkdirSync(join(dir, dirname(file)), { recursive: true });
    fs.copyFileSync(join(root, file), join(dir, file));
  }
  return dir;
}

function build(dir, success = true) {
  const result = spawnSync(process.execPath, ['scripts/build-site.mjs'], { cwd: dir, encoding: 'utf8' });
  assert.equal(result.status === 0, success, result.stderr || result.stdout);
}

test('静态构建只发布页面所需文件，并可重复更新', t => {
  const dir = fixture(t);
  for (const file of ['.env', 'server.mjs', 'api/assistant.js', 'tests/demo.js', 'access.log',
    'js/private.js', 'assets/说明.md', 'assets/private.png', '体验记录/其他.jpg']) {
    fs.mkdirSync(join(dir, dirname(file)), { recursive: true });
    fs.writeFileSync(join(dir, file), 'private-fixture-only');
  }
  build(dir);
  fs.appendFileSync(join(dir, 'index.html'), '<!-- updated -->');
  build(dir);
  const output = join(dir, 'dist');
  const files = fs.readdirSync(output, { recursive: true }).filter(file => fs.lstatSync(join(output, file)).isFile());
  assert.deepEqual(new Set(files), expected);
  for (const file of expected) {
    assert.deepEqual(fs.readFileSync(join(output, file)), fs.readFileSync(join(dir, file)), file);
  }
});

test('遇到未知输出文件时保留原件并终止构建', t => {
  const dir = fixture(t);
  build(dir);
  const file = join(dir, 'dist', 'js', 'private.js');
  fs.writeFileSync(file, 'keep');
  fs.appendFileSync(join(dir, 'index.html'), '<!-- changed -->');
  build(dir, false);
  assert.equal(fs.readFileSync(file, 'utf8'), 'keep');
  assert.deepEqual(fs.readFileSync(join(dir, 'dist', 'index.html')), fs.readFileSync(join(root, 'index.html')));
});

test('拒绝通过资源目录、源文件或输出文件的符号链接读写', t => {
  const dir = fixture(t);
  const source = join(dir, 'logo.svg');
  fs.renameSync(source, source + '.bak');
  fs.symlinkSync(source + '.bak', source);
  build(dir, false);
  fs.unlinkSync(source);
  fs.renameSync(source + '.bak', source);
  fs.renameSync(join(dir, 'js'), join(dir, 'other'));
  fs.symlinkSync(join(dir, 'other'), join(dir, 'js'), 'dir');
  build(dir, false);
  fs.unlinkSync(join(dir, 'js'));
  fs.renameSync(join(dir, 'other'), join(dir, 'js'));
  fs.mkdirSync(join(dir, 'dist'));
  const privateFile = join(dir, 'private');
  fs.writeFileSync(privateFile, 'keep');
  fs.symlinkSync(privateFile, join(dir, 'dist', 'logo.svg'));
  build(dir, false);
  assert.equal(fs.readFileSync(privateFile, 'utf8'), 'keep');
});
