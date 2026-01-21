document.addEventListener('DOMContentLoaded', () => {
    const chatBox = document.getElementById('chat-box');
    const optionsContainer = document.getElementById('options-container');
    const userInput = document.getElementById('user-input');
    const sendBtn = document.getElementById('send-btn');
    const restartBtn = document.getElementById('restart-btn');

    // Функция добавления сообщения в чат
    function addMessage(text, type) {
        const div = document.createElement('div');
        div.className = `message ${type}`;
        // Для AI используем innerHTML, так как он может прислать форматирование (жирный текст и т.д.)
        div.innerHTML = type === 'ai' ? text : `<p>${text}</p>`;
        chatBox.appendChild(div);
        chatBox.scrollTop = chatBox.scrollHeight; // Автопрокрутка вниз
    }

    // Создание кнопок выбора
    function renderOptions(options) {
        optionsContainer.innerHTML = ''; // Очистить старые кнопки
        options.forEach(opt => {
            const btn = document.createElement('button');
            btn.className = 'choice-btn';
            btn.innerText = opt;
            btn.onclick = () => handleAction(opt);
            optionsContainer.appendChild(btn);
        });
    }

    // Отправка действия на сервер
    async function handleAction(actionText) {
        if (!actionText.trim()) return;

        // 1. Показываем выбор пользователя
        addMessage(actionText, 'user');

        // 2. Очищаем поле ввода и кнопки
        userInput.value = '';
        optionsContainer.innerHTML = '';

        // 3. Индикатор загрузки
        const loadingId = 'loading-' + Date.now();
        const loadingDiv = document.createElement('div');
        loadingDiv.className = 'message system';
        loadingDiv.id = loadingId;
        loadingDiv.innerText = 'Мастер пишет...';
        chatBox.appendChild(loadingDiv);

        try {
            const response = await fetch('/action', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: actionText })
            });
            const data = await response.json();

            // Удаляем индикатор загрузки
            document.getElementById(loadingId).remove();

            // Показываем ответ
            addMessage(data.story, 'ai');
            renderOptions(data.options);

        } catch (error) {
            document.getElementById(loadingId).innerText = "Ошибка соединения.";
        }
    }

    // Функция старта игры
    async function startGame() {
        chatBox.innerHTML = '';
        const loadingDiv = document.createElement('div');
        loadingDiv.className = 'message system';
        loadingDiv.innerText = 'Генерация мира...';
        chatBox.appendChild(loadingDiv);

        try {
            const response = await fetch('/start', { method: 'POST' });
            const data = await response.json();

            chatBox.innerHTML = ''; // Убираем "загрузку"
            addMessage(data.story, 'ai');
            renderOptions(data.options);
        } catch (error) {
            chatBox.innerHTML = '<div class="message system">Ошибка запуска игры. Проверьте консоль.</div>';
        }
    }

    // Обработчики событий
    sendBtn.addEventListener('click', () => handleAction(userInput.value));

    userInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleAction(userInput.value);
    });

    restartBtn.addEventListener('click', () => {
        if(confirm("Точно начать заново? Текущий прогресс пропадет.")) {
            startGame();
        }
    });

    // Запуск при загрузке страницы
    startGame();
});