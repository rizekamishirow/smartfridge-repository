const express = require('express');
const db = require('../db');
const router = express.Router();

// GET /api/categories — список категорий для выпадающего списка
router.get('/', (req, res) => {
  res.json(db.prepare('SELECT id, name FROM categories ORDER BY id').all());
});

module.exports = router;
