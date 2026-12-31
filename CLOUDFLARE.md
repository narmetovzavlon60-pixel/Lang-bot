# Mini App + бот на Cloudflare
1. dash.cloudflare.com: регистрация (карта не нужна).
2. Storage & Databases -> D1 -> Create: lang-bot-db. Скопируйте Database ID в wrangler.jsonc, git push.
3. Workers & Pages -> Create -> Import a repository -> Lang-bot. Имя проекта: lang-bot -> Deploy.
4. Проект -> Settings -> Variables and Secrets -> Add, тип Secret: BOT_TOKEN.
5. Откройте https://lang-bot.ВАШ-АДРЕС.workers.dev/setup (все значения true).

Python bot.py больше не запускать: он отключает webhook (вернуть: снова открыть /setup).
Перед учениками: status "verified" у слов и ALLOW_DRAFT "0" в wrangler.jsonc.
Замена токена: обновить Secret и открыть /setup.
