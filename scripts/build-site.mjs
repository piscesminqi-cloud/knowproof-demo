import { copyFileSync, lstatSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = join(root, 'dist');
const groups = new Map([
  ['', ['index.html', 'logo.svg', '小证动作演示.html', '新旧版对比.html', '知证-75秒演示.mp4']],
  ['css', [
    'ai', 'atlas-search', 'atlas', 'base', 'companion', 'flow', 'home', 'lessons',
    'quiz', 'shell', 'task', 'topics', 'tour',
  ].map(name => name + '.css')],
  ['js', [
    'atlas-search', 'atlas-view', 'atlas', 'challenges-basic', 'challenges-graph',
    'challenges-math', 'cmini', 'data-lesson', 'data', 'engine', 'puppet-art', 'puppet',
    'quiz', 'topics-basic', 'topics-graph', 'topics-math', 'ui-assist', 'ui-chat',
    'ui-companion', 'ui-core', 'ui-deep', 'ui-demo', 'ui-guide', 'ui-home', 'ui-lesson',
    'ui-lesson2', 'ui-path', 'ui-rapid', 'ui-report', 'ui-shell', 'ui-support',
    'ui-topics', 'ui-tour', 'ui-verify', 'ui-widgets',
  ].map(name => name + '.js')],
  ['assets', ['atlas-portrait.webp', 'atlas.webp', 'xiaozheng.png']],
  ['体验记录', [
    '01-home-before.jpg', '13-atlas.jpg',
    ...['02-lesson', '03-rapid', '04-result', '05-path', '06-loop', '07-report']
      .flatMap(step => [step + '-before.jpg', step + '-after.jpg']),
  ]],
]);

// 先检查目录和文件本身，避免通过符号链接读取或覆盖站点之外的内容。
const files = [];
for (const [directory, names] of groups) {
  if (!lstatSync(join(root, directory)).isDirectory()) throw new Error('无效的资源目录 ' + directory);
  for (const name of names) {
    const file = join(directory, name);
    if (!lstatSync(join(root, file)).isFile()) throw new Error('无效的资源文件 ' + file);
    files.push(file);
  }
}

// 重建时只覆盖白名单中的普通文件。发现其他内容就停止，避免误删或意外发布。
function checkOutput(directory) {
  const path = join(output, directory);
  if (!lstatSync(path).isDirectory()) throw new Error('无效的输出目录 ' + path);
  for (const name of readdirSync(path)) {
    if (!directory && groups.has(name)) {
      checkOutput(name);
      continue;
    }
    const file = join(path, name);
    const stat = lstatSync(file);
    if (!groups.get(directory).includes(name) || !stat.isFile() || stat.nlink !== 1) {
      throw new Error('拒绝覆盖未知文件或链接 ' + file);
    }
  }
}

if (lstatSync(output, { throwIfNoEntry: false })) checkOutput('');
for (const directory of groups.keys()) mkdirSync(join(output, directory), { recursive: true });
for (const file of files) copyFileSync(join(root, file), join(output, file));
console.log(`已将 ${files.length} 个公开文件复制到 dist/`);
