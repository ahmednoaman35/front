# BLVCK DISTRICT — React Storefront

Streetwear shop and admin dashboard built with React 18 + CSS Modules.

Products, accounts and orders come from the .NET API in a separate repo: [localBrand](https://github.com/ahmednoaman35/localBrand).

---

## 🚀 Quick Start

### Prerequisites
- [Node.js](https://nodejs.org/) (a current LTS version)
- The [localBrand](https://github.com/ahmednoaman35/localBrand) API running on http://localhost:5006

### Steps

```bash
git clone https://github.com/ahmednoaman35/front.git
cd front
npm install
npm start
```

The shop opens at **http://localhost:3000**. In development, API calls and product images are forwarded to port 5006 (`proxy` in `package.json`).

A new database has no products, so the shop shows "New pieces are coming soon" until you add some.

---

## 📄 Pages

| Path | Page |
|------|------|
| `/` | Shop: filter, sort, choose a size, add to bag |
| `/login`, `/register` | Sign in, create an account |
| `/account` | The customer's orders |
| `/admin` | Dashboard, products and orders (admin accounts only) |

Customers must be signed in to check out. Payment is cash on delivery.

---

## 🛍 Managing the shop

Sign in with the admin account set in the API settings, then open `/admin`.

**Products (Catalog)**
- Type sizes separated by commas, such as `S, M, L`. Each size gets its own stock field.
- Leave sizes empty for one-size items and enter a single stock number.
- Save the product first, then use **Image** in its row to upload a photo (JPEG, PNG or WebP, 5 MB max).
- The shop highlights one featured product: the first in the current filter and sort order. Any others marked as featured appear as regular products.

**Orders**
- Each order shows the customer, delivery details, items and sizes.
- Change the status from the list. Cancelling is final and returns the stock.

---

## ✏️ How to Customize

### Brand name
- `src/components/Navbar.jsx` and `src/components/Footer.jsx`
- `src/pages/AdminDashboard.jsx` (sidebar)
- `public/index.html` (`<title>`)

### Colors
Edit the variables in `src/index.css`:

```css
--accent: #c8f000;        /* lime green */
--accent-hover: #d4ff00;  /* lime green on hover */
--accent2: #ff3b1f;       /* red ticker and errors */
```

### Categories
Categories are defined in the API. If you change them there, also update `CATEGORIES` in `src/components/admin/ProductFormModal.jsx`.

---

## 📦 Build for Production

```bash
npm run build
```

This creates a `build/` folder for any static host.

- **API address:** if the API is on a different domain, set `REACT_APP_API_URL` before building, for example in `.env.production.local`:

  ```
  REACT_APP_API_URL=https://api.example.com
  ```

  Then add the storefront's address to `AllowedOrigins` in the API settings. If both share one domain, leave it unset and route `/api` and `/uploads` to the API.
- **Page links:** configure the host to serve `index.html` for unknown paths. Otherwise, opening `/admin` or `/account` directly returns 404.
- Values starting with `REACT_APP_` are visible to every visitor, so never put secrets in them.

---

## 📁 Project Structure

```
front/
├── public/index.html      # HTML shell
└── src/
    ├── api/               # Calls to the API, login token, saved bag
    ├── components/        # Navbar, shop, product card, bag, footer
    │   └── admin/         # Product form and dashboard charts
    ├── data/products.js   # Default category filters and offline sample products
    ├── hooks/             # Signed-in user
    ├── pages/             # Home, login, register, account, admin
    ├── App.jsx            # Routes and bag state
    └── index.css          # Global CSS variables
```

To preview the design without the API, set `REACT_APP_SKIP_PRODUCTS_API=true` in `.env.local` and restart. The shop then shows the sample products, which cannot be ordered.

---

## 🛠 Tech Stack
- React 18, React Router 6, Create React App
- CSS Modules (no external UI library)
- Google Fonts (Barlow, Barlow Condensed, Share Tech Mono)
