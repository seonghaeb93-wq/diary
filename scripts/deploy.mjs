// 테스트와 빌드를 한 뒤 결과(dist)를 gh-pages 브랜치에 올린다. 사용법: npm run deploy
import { execFileSync, execSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';

const git = (args, cwd) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();

execSync('npm test && npm run build', { stdio: 'inherit' });

const remote = git(['remote', 'get-url', 'origin']);
const name = git(['config', 'user.name']);
const email = git(['config', 'user.email']);

// Jekyll 처리를 끈다.
writeFileSync('dist/.nojekyll', '');
git(['init', '-q', '-b', 'gh-pages'], 'dist');
git(['config', 'user.name', name], 'dist');
git(['config', 'user.email', email], 'dist');
git(['config', 'core.autocrlf', 'false'], 'dist');
git(['add', '-A'], 'dist');
git(['commit', '-q', '-m', 'deploy'], 'dist');
// gh-pages에는 빌드 결과만 있으므로 매번 덮어쓴다.
git(['push', '-f', remote, 'gh-pages'], 'dist');
rmSync('dist/.git', { recursive: true, force: true });
console.log('올렸습니다. 사이트에 반영되기까지 1~2분 걸립니다.');
