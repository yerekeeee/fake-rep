from flask import Flask, render_template, request, jsonify, session
import google.generativeai as genai
import os
import json
import uuid

app = Flask(__name__)
app.secret_key = "super_secret_rpg_key"  # Нужен для сессий

# Настройка API (берем из среды или вставь свой ключ сюда)
API_KEY = "AIzaSyCDGVy9UNbduhgqLiX2WcHIXwzCtwN5Tk4"
genai.configure(api_key=API_KEY)

# Хранилище истории игр в памяти (для простоты)
# В продакшене лучше использовать Redis или Базу Данных
GAMES = {}

# Системный промпт, заставляющий ИИ быть движком игры
SYSTEM_PROMPT = """
Ты — Game Master текстовой RPG. 
Твоя задача: вести игру, описывать мир и предлагать выбор.
Ты ОБЯЗАН отвечать ТОЛЬКО в формате JSON.
Структура JSON ответа:
{
    "story": "Текст описания ситуации (используй HTML теги <b>, <i>, <br> для форматирования)...",
    "options": ["Действие 1", "Действие 2", "Действие 3"]
}
Если игра только началась, придумай случайный жанр (фэнтези, космос, киберпанк) и завязку.
Варианты действий (options) должны быть краткими.
Всегда давай 3-4 варианта выбора.
"""


def get_gemini_response(user_id, user_input=None):
    history = GAMES.get(user_id, [])

    # Модель Gemini 2.5 Flash или 2.0 Flash (они поддерживают JSON mode лучше всего)
    model = genai.GenerativeModel('models/gemini-2.5-flash',
                                  system_instruction=SYSTEM_PROMPT,
                                  generation_config={"response_mime_type": "application/json"})

    chat = model.start_chat(history=history)

    message = user_input if user_input else "Начни новую игру. Придумай интригующую завязку."

    try:
        response = chat.send_message(message)
        response_json = json.loads(response.text)

        # Сохраняем историю
        GAMES[user_id] = chat.history
        return response_json
    except Exception as e:
        return {
            "story": f"Ошибка системы связи: {str(e)}. Попробуйте обновить страницу.",
            "options": ["Попробовать снова"]
        }


@app.route('/')
def index():
    # Создаем уникальный ID для игрока
    if 'user_id' not in session:
        session['user_id'] = str(uuid.uuid4())
    return render_template('index.html')


@app.route('/start', methods=['POST'])
def start_game():
    user_id = session['user_id']
    GAMES[user_id] = []  # Очищаем историю
    response = get_gemini_response(user_id)
    return jsonify(response)


@app.route('/action', methods=['POST'])
def action():
    user_id = session['user_id']
    user_text = request.json.get('action')
    response = get_gemini_response(user_id, user_text)
    return jsonify(response)


if __name__ == '__main__':
    app.run(debug=True, port=5000)