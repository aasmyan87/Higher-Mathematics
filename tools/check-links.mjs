import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const projectDir = path.resolve(scriptDir, '..');
const linksPath = path.join(projectDir, 'links.md');
const markdown = fs.readFileSync(linksPath, 'utf8');
const urls = [...new Set(
  [...markdown.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)].map((match) => match[1]),
)];

if (urls.length === 0) {
  console.error(`В ${path.relative(projectDir, linksPath)} не найдены Markdown-ссылки http(s).`);
  process.exit(1);
}

const headers = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
};
const timeoutMs = 10_000;
let okCount = 0;
let httpErrorCount = 0;
let networkErrorCount = 0;
let timeoutCount = 0;

console.log(`Проверяемых ссылок: ${urls.length} (источник: ${path.relative(projectDir, linksPath)})`);

for (const url of urls) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      headers,
      signal: controller.signal,
    });
    if (res.ok) {
      okCount += 1;
      console.log(`HTTP_OK\t${res.status}\t${url}`);
    } else {
      httpErrorCount += 1;
      console.log(`HTTP_ERROR\t${res.status}\t${url}`);
    }
    await res.body?.cancel().catch(() => {});
  } catch (error) {
    if (controller.signal.aborted) {
      timeoutCount += 1;
      console.log(`TIMEOUT\t${timeoutMs} ms\t${url}`);
    } else {
      networkErrorCount += 1;
      const detail = error.cause?.code
        ? `${error.cause.code}: ${error.message}`
        : error.message;
      console.log(`NETWORK_ERROR\t${detail}\t${url}`);
    }
  } finally {
    clearTimeout(timer);
  }
}

console.log(
  `\nИтог: HTTP_OK=${okCount}, HTTP_ERROR=${httpErrorCount}, `
  + `NETWORK_ERROR=${networkErrorCount}, TIMEOUT=${timeoutCount}`,
);
console.log('NETWORK_ERROR и TIMEOUT не доказывают, что ссылка удалена: повторите проверку при доступе к сети.');
