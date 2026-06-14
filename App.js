import React, { useState, useEffect } from 'react';
import './App.css';

function App() {
  const [items, setItems] = useState([]);
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [recipe, setRecipe] = useState('');
  const [loading, setLoading] = useState(false);
  const [language, setLanguage] = useState('English');

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/items');
      const data = await res.json();
      setItems(data);
    } catch (err) {
      console.error("Error fetching items");
    }
  };

  const handleAddItem = async (e) => {
    e.preventDefault();
    if (!name || !quantity || !expiryDate) return;

    const newItem = { name, quantity: Number(quantity), expiryDate };
    try {
      await fetch('http://localhost:5000/api/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newItem)
      });
      setName(''); setQuantity(''); setExpiryDate('');
      fetchItems();
    } catch (err) {
      alert("Failed to add item");
    }
  };

  const handleDelete = async (id) => {
    await fetch(`http://localhost:5000/api/items/${id}`, { method: 'DELETE' });
    fetchItems();
  };

  const generateRecipe = async () => {
    if (items.length === 0) {
      alert("Pantry is empty! Please add some ingredients first.");
      return;
    }
    setLoading(true);
    setRecipe('');
    const ingredientNames = items.map(i => i.name);

    try {
      const res = await fetch('http://localhost:5000/api/generate-recipe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ingredients: ingredientNames, language: language })
      });
      const data = await res.json();
      setRecipe(data.recipe);
    } catch (err) {
      setRecipe("Failed to connect to AI assistant.");
    }
    setLoading(false);
  };

  // --- ఎక్స్‌పైరీ అలర్ట్ లాజిక్ ---
  const getExpiryStatus = (expiryDateStr) => {
    const today = new Date();
    today.setHours(0,0,0,0);
    const expiry = new Date(expiryDateStr);
    expiry.setHours(0,0,0,0);
    
    const diffTime = expiry - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) return { label: 'Expired 🚨', className: 'badge-expired', color: '#ef4444' };
    if (diffDays <= 3) return { label: 'Expiring Soon ⚠️', className: 'badge-warning', color: '#f59e0b' };
    return { label: 'Fresh ✅', className: 'badge-fresh', color: '#10b981' };
  };

  return (
    <div className="container">
      {/* 1. సరిచేసిన అందమైన మరియు రీడబుల్ హెడ్డింగ్ */}
      <div className="header-container">
        <span className="header-logo">🍎</span>
        <h1 className="main-title">SmartShelf: Smart Pantry Tracker</h1>
      </div>
      
      <div className="grid">
        {/* Left Side: Input Form Box */}
        <div className="section-box">
          <h3>Add Item to Fridge / Shelf</h3>
          <form onSubmit={handleAddItem}>
            <input type="text" placeholder="Item Name (e.g., Milk, Tomato)" value={name} onChange={e => setName(e.target.value)} />
            <input type="number" placeholder="Quantity" value={quantity} onChange={e => setQuantity(e.target.value)} />
            <input type="date" value={expiryDate} onChange={e => setExpiryDate(e.target.value)} />
            
            <button type="submit" className="add-btn">Add to Pantry</button>
          </form>

          {/* Language Option Selector */}
          <div style={{ marginTop: '25px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ color: '#8b949e', fontSize: '14px' }}>Recipe Language:</span>
            <select value={language} onChange={e => setLanguage(e.target.value)} style={{ width: '60%', margin: 0, padding: '8px' }}>
              <option value="English">English</option>
              <option value="Telugu">తెలుగు (Telugu)</option>
            </select>
          </div>

          <button className="ai-btn" onClick={generateRecipe}>
            {loading ? "AI is Thinking... ⏳" : "✨ Generate AI Recipe"}
          </button>
        </div>

        {/* Right Side: Pantry List View */}
        <div className="section-box">
          <h3>Current Stock (Analytics Logs)</h3>
          {items.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '30px', color: '#8b949e' }}>
              <p style={{ fontSize: '40px', margin: 0 }}>🫙</p>
              <p>Your pantry is completely empty!</p>
            </div>
          ) : (
            <ul>
              {items.map(item => {
                const status = getExpiryStatus(item.expiryDate);
                return (
                  <li key={item._id} className="stock-card" style={{ borderLeftColor: status.color }}>
                    <div>
                      <span style={{ fontSize: '16px', fontWeight: 'bold', color: '#f0f6fc' }}>{item.name}</span>
                      <span style={{ color: '#8b949e', marginLeft: '8px' }}>({item.quantity} units)</span>
                      <br />
                      <span className={`badge ${status.className}`}>{status.label}</span>
                      <span style={{ color: '#8b949e', fontSize: '12px', marginLeft: '10px' }}>Exp: {item.expiryDate}</span>
                    </div>
                    <button className="del-btn" onClick={() => handleDelete(item._id)}>Use/Delete</button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* AI Recipe Output Display Box */}
      {recipe && (
        <div className="recipe-box">
          <h3>🍳 {language === 'Telugu' ? '🎁 మీ కోసం ప్రత్యేక వంటకం:' : 'Suggested AI Recipe:'}</h3>
          <div className="recipe-text" style={{ whiteSpace: 'pre-wrap' }}>{recipe}</div>
        </div>
      )}
    </div>
  );
}

export default App;