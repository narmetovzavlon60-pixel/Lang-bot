# Termux (Redmi 9A)
Termux берите из F-Droid или GitHub. Zip скачайте в «Загрузки».

## 1. Установка
    pkg update && pkg upgrade -y
    pkg install -y python unzip clang tur-repo
    termux-setup-storage
    cd ~ && unzip ~/storage/downloads/lingvo_bot.zip && cd lingvo
    export AIOHTTP_NO_EXTENSIONS=1 MULTIDICT_NO_EXTENSIONS=1 YARL_NO_EXTENSIONS=1
    export FROZENLIST_NO_EXTENSIONS=1 PROPCACHE_NO_EXTENSIONS=1
    pip install -r requirements.txt

Если падает на pydantic-core (maturin / Rust): выполните
`pkg install python-pydantic-core` и `pip install "aiogram==3.31.0"`.
Если и это не помогло, пришлите вывод `uname -m; python -V` и последние 20 строк ошибки.

## 2. Запуск
    termux-wake-lock
    python bot.py
Ждите строку «Запущен @имя_бота». В Telegram: /start -> язык -> «Darsni boshlash».
Проверьте кнопки, ввод слова, /stats, /errors. Стоп: Ctrl+C.
Отключите для Termux экономию батареи в настройках MIUI.
Не запускайте две копии бота (ошибка Conflict).

## 3. Замена токена
    nano .env      # строка BOT_TOKEN=...
.env скрытый файл (ls -a).

## 4. Новые слова
    python tools/batch.py make en A1 20
    nano todo_en_A1.csv          # заполнить uz и example
    python tools/batch.py build todo_en_A1.csv en A1
Проверьте переводы, замените status на "verified", перезапустите бота.
Для русского пока есть только уровень B2: python tools/batch.py make ru B2 20
Перед учениками: ALLOW_DRAFT=0 (иначе видны черновики). Стартовые 24 слова тоже draft.

## 5. Резервная копия
    python -c "import sqlite3;a=sqlite3.connect('lingvo.db');a.backup(sqlite3.connect('backup.db'))"
При обновлении проекта не удаляйте lingvo.db и .env.

## Для новой сессии Claude
Пришлите README.md, docs/ARCHITECTURE.md и один нужный файл .py.

Источники списков: CEFR-J Wordlist 1.5 (Tono Lab, TUFS); Octanove C1/C2 (CC BY-SA 4.0).
