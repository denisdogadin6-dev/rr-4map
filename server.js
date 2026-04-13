const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3000;

// Подключаемся к БД
const db = new sqlite3.Database('./database.sqlite');

// Создаём таблицы, если их нет
db.serialize(() => {
  // Таблица водоёмов
  db.run(`
    CREATE TABLE IF NOT EXISTS waterbodies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL
    )
  `);

  // Таблица точек клёва
  db.run(`
    CREATE TABLE IF NOT EXISTS fishing_spots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      waterbody_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      coordinates TEXT,
      bait TEXT,
      groundbait TEXT,
      rod_type TEXT,
      rod_specifics TEXT,
      trophy_weight REAL,
      photo_url TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(waterbody_id) REFERENCES waterbodies(id)
    )
  `);

  // Заполняем водоёмы, если таблица пуста (список всех водоёмов из игры)
  const waterbodiesList = [
    'оз. Комариное', 'оз. Лосиное', 'р .Вьюнок', 'оз. Старый Острог', 'р. Белая', 'оз. Ладожское', 'оз. Куори',
    'р. Волхов', 'р. Яма', 'оз. Медное', 'р. Нижняя Тунгуска', 'оз. Медвежье', 'р. Севреский Донец', 'р. Ахтуба',
    'оз. Янтарное'
  ];
  waterbodiesList.forEach(name => {
    db.run(`INSERT OR IGNORE INTO waterbodies (name) VALUES (?)`, [name]);
  });
});

// Настройка загрузки фото
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = './uploads';
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, unique + path.extname(file.originalname));
  }
});
const upload = multer({ storage });

app.use(express.json());
app.use(express.static('public'));
app.use('/uploads', express.static('uploads'));

// API: получить список водоёмов
app.get('/api/waterbodies', (req, res) => {
  db.all('SELECT * FROM waterbodies ORDER BY name', (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// API: получить точки клёва для конкретного водоёма
app.get('/api/spots/:waterbodyId', (req, res) => {
  const { waterbodyId } = req.params;
  db.all('SELECT * FROM fishing_spots WHERE waterbody_id = ? ORDER BY created_at DESC', [waterbodyId], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// API: добавить новую точку клёва (с фото)
app.post('/api/spots', upload.single('photo'), (req, res) => {
  const {
    waterbody_id,
    name,
    coordinates,
    bait,
    groundbait,
    rod_type,
    rod_specifics,
    trophy_weight
  } = req.body;

  const photo_url = req.file ? `/uploads/${req.file.filename}` : null;

  db.run(
    `INSERT INTO fishing_spots 
      (waterbody_id, name, coordinates, bait, groundbait, rod_type, rod_specifics, trophy_weight, photo_url)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [waterbody_id, name, coordinates, bait, groundbait, rod_type, rod_specifics, trophy_weight || null, photo_url],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ id: this.lastID, photo_url });
    }
  );
});

app.listen(PORT, () => {
  console.log(`Сервер запущен на http://localhost:${PORT}`);
});