import asyncio, logging, sys
from aiogram import Bot, Dispatcher
from aiogram.client.default import DefaultBotProperties
import config, content, db as database
from handlers import router, RateLimit

async def main():
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    if not config.BOT_TOKEN or "REPLACE" in config.BOT_TOKEN:
        sys.exit("Впишите BOT_TOKEN в .env")
    items = content.load()
    if not items:
        sys.exit("Нет уроков: проверьте content/ и ALLOW_DRAFT")
    bot = Bot(config.BOT_TOKEN, default=DefaultBotProperties(parse_mode="HTML"))
    dp = Dispatcher(db=database.connect(), items=items)
    limiter = RateLimit()
    dp.message.middleware(limiter)
    dp.callback_query.middleware(limiter)
    dp.include_router(router)
    me = await bot.get_me()
    logging.info("Запущен @%s, слов: %d", me.username, len(items))
    await bot.delete_webhook()
    await dp.start_polling(bot)

if __name__ == "__main__":
    asyncio.run(main())
