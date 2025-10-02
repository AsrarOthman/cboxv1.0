// backend/src/index.js
require('dotenv').config();
const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const bcrypt = require('bcrypt');
const { pool } = require('./db');
const foldersRouter = require('./routes/folders');
const cleanupJob = require('./jobs/cleanup');
const cors = require("cors"); 


const app = express();
app.use(express.json());


app.use(cors({
  origin: "http://localhost:5173"
}));


// serve uploaded files statically (but require password check via routes)
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads'), {
  fallthrough: false
}));


app.use('/api/folders', foldersRouter);

app.post("/api/folders", (req, res) => {
  const { name } = req.body;
  if (!name) {
    return res.status(400).json({ error: "Folder name is required" });
  }

  // Simpan ke DB (contoh dummy)
  res.status(201).json({ message: "Folder created", folder: name });
});


const PORT = process.env.PORT || 3003;
app.listen(PORT, () => {
  console.log(`Server listening on ${PORT}`);
});

// start cleanup job (runs every minute)
cleanupJob.start();

