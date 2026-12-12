# Проверка ссылок запуска

12 декабря 2026 года выполнены HTTPS GET по всем 30 значениям `launchUrl`
из [каталога](../../data/catalog.json) на коммите `d7bcdff`. Каждый запрос
вернул HTTP 200 и сохранил исходный адрес. Названия проверены вручную
по `title` и `h1`. Исправлять ссылки не потребовалось.

| Источник | Страницы с ожидаемой игрой | Особенности названий |
| --- | ---: | --- |
| CrazyGames | 27 из 27 | У Fireboy and Watergirl указаны подзаголовки Forest Temple и Elements. У Moto X3M Pool Party и Spooky Land добавлены номера 5 и 6. OvO называется OvO Game. |
| Simon Tatham’s Portable Puzzle Collection | 3 из 3 | Судоку — Solo, Сапёр — Mines, Солитер — Pegs. |

В тот же день на коммите `51dc1f4` повторная проверка по команде ниже
подтвердила все 30 адресов, статусы HTTP 200 и ожидаемые заголовки `title`.
Локальную обложку каждой игры проверяет `npm test` по заголовку WebP
и длине файла.

Для повторной проверки из корня проекта нужны Node.js, curl и интернет.
Команда выводит исходное название, статус, конечный адрес и заголовок
для ручной сверки. В `npm test` сетевых запросов нет.

```sh
node --input-type=module <<'JS'
import games from './data/catalog.json' with { type: 'json' }
import { spawnSync } from 'node:child_process'
for (const game of games) {
  const { status, stderr, stdout } = spawnSync('curl', [
    '-sSL', '--proto', '=https', '--max-time', '20', '--max-redirs', '4',
    '-w', '\n%{response_code} %{url_effective}', game.launchUrl
  ], { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 })
  const title = stdout?.match(/<title\b[^>]*>(.*?)<\/title>/is)?.[1]
  console.log(game.title, status === 0 ? stdout.split('\n').at(-1) : stderr, title)
}
JS
```

Ответ страницы не подтверждает загрузку игрового движка. Доступность
зависит от сети, региона и внешнего сайта. Перед показом жюри стоит
открыть игру в целевом браузере и вернуться в подборку.
