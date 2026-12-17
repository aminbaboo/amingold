CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  karat INTEGER NOT NULL,
  weight_g REAL NOT NULL,
  making_per_g REAL NOT NULL,
  status TEXT NOT NULL DEFAULT 'Ready to ship',
  icon TEXT NOT NULL DEFAULT '💍',
  image_url TEXT DEFAULT '',
  description TEXT DEFAULT '',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  city TEXT NOT NULL,
  address TEXT NOT NULL,
  payment_method TEXT NOT NULL,
  items_json TEXT NOT NULL,
  total_pkr INTEGER NOT NULL,
  status TEXT DEFAULT 'Pending',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS inquiries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT DEFAULT '',
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

INSERT OR IGNORE INTO settings (key, value) VALUES
  ('rate_mode', 'manual'),
  ('sell_24k_tola', '405500'),
  ('buy_24k_tola', '403500'),
  ('rate_source', 'AMIN GOLD Manual Rate'),
  ('rate_updated', datetime('now'));

INSERT INTO products (title, category, karat, weight_g, making_per_g, status, icon, image_url, description)
VALUES
  ('Sovereign Cocktail Ring in 21K Gold', 'Gold Rings', 21, 9.59, 2200, 'Ready to ship', '💍', '', 'Hand-finished 21K gold statement ring balanced for daily luxury wear.'),
  ('Imperial Single Kara in 21K Gold', 'Bangles & Kara', 21, 34.2, 2400, 'Ready to ship', '⭕', '', 'Solid-feel sculpted 21K kara with smooth inner comfort profile.'),
  ('Heritage Choker Necklace in 22K', 'Necklaces', 22, 28.5, 2800, 'Made on request', '📿', '', 'Artisanal 22K gold choker inspired by classic South Asian vault pieces.'),
  ('Solitaire Diamond Ring in 18K Gold', 'Diamond', 18, 4.8, 6500, 'Ready to ship', '💎', '', 'Precision-set solitaire brilliance mounted in durable 18K white/yellow gold.'),
  ('Royal Bridal Set in 22K Gold', 'Bridal', 22, 62.0, 3000, 'Made on request', '👑', '', 'Complete bridal necklace and earring ensemble crafted in 22K gold.'),
  ('AMIN 24K Mint Gold Bar (1 Tola)', 'Gold Bars', 24, 11.664, 250, 'Ready to ship', '🪙', '', '999.9 fine 24K gold bar weighing 11.664g (1 tola) for savings and gifting.');
