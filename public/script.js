// Глобальные переменные
let currentWaterbodyId = null;

// Загрузка списка водоёмов
async function loadWaterbodies() {
    const res = await fetch('/api/waterbodies');
    const waterbodies = await res.json();
    const container = document.getElementById('waterbodies-list');
    container.innerHTML = '';
    waterbodies.forEach(wb => {
        const div = document.createElement('div');
        div.className = 'waterbody-item';
        div.textContent = wb.name;
        div.dataset.id = wb.id;
        div.addEventListener('click', () => selectWaterbody(wb.id, wb.name));
        container.appendChild(div);
    });
}

// Выбор водоёма
async function selectWaterbody(id, name) {
    currentWaterbodyId = id;
    document.getElementById('current-waterbody').innerHTML = `🎣 ${name}`;
    document.getElementById('add-spot-btn').disabled = false;

    // Убираем активный класс у всех
    document.querySelectorAll('.waterbody-item').forEach(el => el.classList.remove('active'));
    // Добавляем активный выбранному
    const activeEl = [...document.querySelectorAll('.waterbody-item')].find(el => el.dataset.id == id);
    if(activeEl) activeEl.classList.add('active');

    await loadSpots(id);
}

// Загрузка точек для водоёма
async function loadSpots(waterbodyId) {
    const res = await fetch(`/api/spots/${waterbodyId}`);
    const spots = await res.json();
    const container = document.getElementById('spots-list');
    if(spots.length === 0) {
        container.innerHTML = '<div class="no-spots">🐟 Пока нет добавленных точек. Станьте первым! 🎣</div>';
        return;
    }
    container.innerHTML = '';
    spots.forEach(spot => {
        const card = document.createElement('div');
        card.className = 'spot-card';

        // Фото
        let imgHtml = '';
        if(spot.photo_url) {
            imgHtml = `<img class="spot-img" src="${spot.photo_url}" alt="Фото точки">`;
        } else {
            imgHtml = `<div class="spot-img" style="background:#d9cdab; display:flex; align-items:center; justify-content:center;">📸 Нет фото</div>`;
        }

        // Дополнительные параметры снасти
        let specificsHtml = '';
        if(spot.rod_specifics) {
            specificsHtml = `<div class="spot-detail"><span class="label">⚙️ ${spot.rod_type}</span> ${spot.rod_specifics}</div>`;
        } else if(spot.rod_type) {
            specificsHtml = `<div class="spot-detail"><span class="label">🎣 Удилище</span> ${spot.rod_type}</div>`;
        }

        // Вес трофея
        let trophyHtml = '';
        if(spot.trophy_weight && spot.trophy_weight > 0) {
            trophyHtml = `<div class="trophy-badge">🏆 Трофей: ${spot.trophy_weight} кг</div>`;
        }

        card.innerHTML = `
            ${imgHtml}
            <div class="spot-info">
                <div class="spot-name">${escapeHtml(spot.name)}</div>
                ${spot.coordinates ? `<div class="spot-detail"><span class="label">📍 Координаты</span> ${escapeHtml(spot.coordinates)}</div>` : ''}
                ${spot.bait ? `<div class="spot-detail"><span class="label">🐛 Наживка</span> ${escapeHtml(spot.bait)}</div>` : ''}
                ${spot.groundbait ? `<div class="spot-detail"><span class="label">🍂 Прикорм</span> ${escapeHtml(spot.groundbait)}</div>` : ''}
                ${specificsHtml}
                ${trophyHtml}
                <div class="spot-detail"><small>📅 ${new Date(spot.created_at).toLocaleDateString()}</small></div>
            </div>
        `;
        container.appendChild(card);
    });
}

// Отображение / скрытие модалки
const modal = document.getElementById('spot-modal');
const addBtn = document.getElementById('add-spot-btn');
const closeSpan = document.querySelector('.close');

addBtn.addEventListener('click', () => {
    if(!currentWaterbodyId) return;
    document.getElementById('waterbody-id').value = currentWaterbodyId;
    document.getElementById('spot-form').reset();
    document.getElementById('rod-specifics-group').style.display = 'none';
    modal.style.display = 'block';
});
closeSpan.addEventListener('click', () => modal.style.display = 'none');
window.addEventListener('click', (e) => { if(e.target === modal) modal.style.display = 'none'; });

// Показывать поле специфики снасти в зависимости от типа удилища
const rodTypeSelect = document.getElementById('rod-type');
rodTypeSelect.addEventListener('change', () => {
    const specificsGroup = document.getElementById('rod-specifics-group');
    const specificsInput = document.getElementById('rod-specifics');
    if(rodTypeSelect.value === 'Маховое') {
        specificsGroup.style.display = 'block';
        specificsInput.placeholder = 'Глубина спуска поплавка (м), например: 1.5';
    } else if(rodTypeSelect.value === 'Донное' || rodTypeSelect.value === 'Фидер') {
        specificsGroup.style.display = 'block';
        specificsInput.placeholder = 'Клипса (м), длина поводка, например: клипса 45м';
    } else if(rodTypeSelect.value) {
        specificsGroup.style.display = 'block';
        specificsInput.placeholder = 'Длина/тест/катушка и т.д.';
    } else {
        specificsGroup.style.display = 'none';
    }
});

// Отправка формы
const form = document.getElementById('spot-form');
form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(form);
    const res = await fetch('/api/spots', {
        method: 'POST',
        body: formData
    });
    if(res.ok) {
        modal.style.display = 'none';
        if(currentWaterbodyId) await loadSpots(currentWaterbodyId);
    } else {
        alert('Ошибка при сохранении. Попробуйте ещё раз.');
    }
});

// Экранирование для безопасности
function escapeHtml(str) {
    if(!str) return '';
    return str.replace(/[&<>]/g, function(m) {
        if(m === '&') return '&amp;';
        if(m === '<') return '&lt;';
        if(m === '>') return '&gt;';
        return m;
    });
}

// Инициализация
loadWaterbodies();