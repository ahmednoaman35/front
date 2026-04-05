# BLVCK DISTRICT — React Project

Streetwear shop frontend built with React 18 + CSS Modules.

---

## 🚀 Quick Start

### Prerequisites
- [Node.js](https://nodejs.org/) v16 or higher
- npm (comes with Node)

### Steps

```bash
# 1. Open a terminal in this folder
cd blvck-district

# 2. Install dependencies (only once)
npm install

# 3. Start the dev server
npm start
```

Your browser will open at **http://localhost:3000** automatically.

---

## 📁 Project Structure

```
blvck-district/
├── public/
│   └── index.html          # HTML shell
├── src/
│   ├── components/
│   │   ├── Cursor.jsx          # Custom animated cursor
│   │   ├── Cursor.module.css
│   │   ├── Navbar.jsx          # Fixed top nav with bag counter
│   │   ├── Navbar.module.css
│   │   ├── Ticker.jsx          # Red scrolling banner
│   │   ├── Ticker.module.css
│   │   ├── Shop.jsx            # Shop section (filter + sort + grid)
│   │   ├── Shop.module.css
│   │   ├── ProductCard.jsx     # Individual product card
│   │   ├── ProductCard.module.css
│   │   ├── BagDrawer.jsx       # Slide-in bag sidebar
│   │   ├── BagDrawer.module.css
│   │   ├── Footer.jsx
│   │   └── Footer.module.css
│   ├── data/
│   │   └── products.js         # ← Edit your products here
│   ├── App.jsx                 # Root component
│   ├── index.js                # Entry point
│   └── index.css               # Global CSS variables
└── package.json
```

---

## ✏️ How to Customize

### Change the brand name
- Open `src/components/Navbar.jsx` → update `BLVCK.DISTRICT`
- Open `src/components/Footer.jsx` → same
- Open `public/index.html` → update `<title>`

### Add / edit products
Open `src/data/products.js` and edit the `PRODUCTS` array:

```js
{
  id: 9,
  name: 'My New Product',
  category: 'Tops',           // must match a CATEGORIES entry
  price: 1200,
  oldPrice: 1500,             // set to null if no sale
  badge: 'New Drop',          // or null
  badgeType: 'new',           // 'new' | 'hot' | 'limited' | null
  sizes: ['S', 'M', 'L', { label: 'XL', out: true }],
  featured: false,            // only ONE product should be true
}
```

### Add real product photos
In `ProductCard.jsx`, replace the `<svg>` placeholder with:

```jsx
<img
  src={product.image}   // add an `image` field to your product data
  alt={product.name}
  className={styles.art}
  style={{ objectFit: 'cover' }}
/>
```

Then add an `image` URL to each product in `products.js`.

### Change accent color
Open `src/index.css` and update:
```css
--accent: #c8f000;   /* the lime green */
--accent2: #ff3b1f;  /* the red ticker */
```

---

## 📦 Build for Production

```bash
npm run build
```

This creates a `build/` folder you can deploy to any static host
(Netlify, Vercel, GitHub Pages, etc.).

---

## 🛠 Tech Stack
- React 18
- CSS Modules (zero external UI libraries)
- Google Fonts (Barlow Condensed, Share Tech Mono)
