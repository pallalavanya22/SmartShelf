const express = require('express');
const mongoose = require('mongoose');
const mysql = require('mysql2/promise');
const cors = require('cors');
const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// --- 1. DATABASES CONNECTION ---

// MongoDB Setup (For Pantry Items & Expiry)
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✅ MongoDB Connected'))
  .catch(err => console.error('❌ MongoDB Error:', err));

const ItemSchema = new mongoose.Schema({
  name: String,
  quantity: Number,
  expiryDate: String,
  status: { type: String, default: 'Fresh' }
});
const Item = mongoose.model('Item', ItemSchema);

// MySQL Setup (For Users/Analytics)
let mysqlConn;
async function connectMySQL() {
  try {
    mysqlConn = await mysql.createConnection({
      host: process.env.MYSQL_HOST,
      user: process.env.MYSQL_USER,
      password: process.env.MYSQL_PASSWORD,
      database: process.env.MYSQL_DATABASE
    });
    console.log('✅ MySQL Connected');
  } catch (err) {
    console.error('❌ MySQL Error:', err.message);
  }
}
connectMySQL();

// --- 2. API ROUTES ---

// Fetch all pantry items
app.get('/api/items', async (req, res) => {
  try {
    const items = await Item.find();
    res.json(items);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add new item to pantry
app.post('/api/items', async (req, res) => {
  try {
    const newItem = new Item(req.body);
    await newItem.save();
    
    if (mysqlConn) {
      await mysqlConn.execute(
        'INSERT INTO logs (action, item_name) VALUES (?, ?)',
        ['ADDED', req.body.name]
      );
    }
    res.json(newItem);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete an item
app.delete('/api/items/:id', async (req, res) => {
  try {
    const item = await Item.findByIdAndDelete(req.params.id);
    if (mysqlConn && item) {
      await mysqlConn.execute(
        'INSERT INTO logs (action, item_name) VALUES (?, ?)',
        ['WASTED_OR_USED', item.name]
      );
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// AI Recipe Generator Route (With Multi-language Support)
app.post('/api/generate-recipe', async (req, res) => {
  // ఫ్రంటెండ్ నుండి ఐటమ్స్‌తో పాటు యూజర్ ఎంచుకున్న లాంగ్వేజ్‌ను కూడా తీసుకుంటున్నాం
  const { ingredients, language } = req.body; 
  
  if (!ingredients || ingredients.length === 0) {
    return res.status(400).json({ recipe: "Please select the ingredients you have!" });
  }

  try {
    const ai = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = ai.getGenerativeModel({ model: "gemini-2.5-flash" });
    
    // యూజర్ సెలెక్ట్ చేసుకున్న లాంగ్వేజ్ ని బట్టి మాత్రమే సమాధానం ఇవ్వమని AI కి ప్రాంప్ట్ ఇస్తున్నాం
    const prompt = `I have these ingredients: ${ingredients.join(', ')}. 
                    Suggest a simple recipe I can make. Format it nicely with Steps.
                    CRITICAL REQUIREMENT: You must write the entire output (recipe name, ingredients, instructions) strictly in ${language === 'Telugu' ? 'Telugu language (తెలుగు)' : 'English language'}.`;
    
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    res.json({ recipe: text });
  } catch (err) {
    console.error("Gemini AI SDK Error:", err);
    res.json({ recipe: "There was an issue connecting to the AI Recipe assistant. Please try clicking the button again! 🍳" });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 SmartShelf Server on port ${PORT}`));