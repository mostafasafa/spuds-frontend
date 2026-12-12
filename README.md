# Spuds Frontend

Spuds is a food-ordering website for a single baked-potato restaurant. Guests can browse the menu and create an account. Customers can build their own loaded potato with a live price, manage a cart, place pickup or delivery orders, track each order (the status refreshes automatically every 5 seconds), see their order history and update their profile. Admins use a dashboard to manage orders, menu items, toppings and user accounts, and new orders appear on the dashboard automatically.

This repository is the **frontend**, written in HTML, CSS and plain JavaScript (Fetch API). It talks to the Spuds backend REST API using JSON only, and never connects to the database directly. The login session is an HttpOnly cookie set by the backend, so this code never reads or stores the token.

Backend repository: `spuds-backend` (link in the project report).

## Third-party plugins

| Plugin | Use |
|---|---|
| Bootstrap 5.3.9 (CDN, with integrity hash) | Responsive grid, navbar, forms, buttons and dashboard tabs |

All other styling is in `css/style.css` (based on the lab's base styles, including CSS transitions and keyframe animations). The food images in `images/` are simple SVG drawings made for this project.

## Pages

| Page | Access | Use cases |
|---|---|---|
| `index.html` | Public | Browse menu, search and filter, add to cart, countdown to *Avengers: Doomsday* in Egypt (bonus) |
| `signup.html`, `login.html` | Public | Register, login, invalid login |
| `build.html` | Customer | Build your own potato (live price), add to cart |
| `cart.html` | Customer | View / edit cart, place order |
| `order.html` | Customer (own) or admin | Order confirmation and tracking (auto-refresh) |
| `orders.html` | Customer | Order history |
| `profile.html` | Customer | Update profile, logout |
| `admin.html` | Admin | Manage orders, menu, toppings and users |

## Steps to run

1. Clone this repository **next to** the backend so the folders look like this:
   ```
   projects/
   ├── spuds-backend/
   └── spuds-frontend/
   ```
2. Follow the backend README (install, `.env` with `FRONTEND_DIR=../spuds-frontend`, starter data, `npm start`).
3. Open **http://localhost:5000** in the browser. The backend serves these files, so the page and the API share one origin and the `SameSite=Strict` login cookie works.
4. Log in with the admin account from the backend `.env`, or sign up as a new customer.

Opening the HTML files directly (or with Live Server) is not supported, because the login cookie is only sent to the backend's origin.

## Folder structure

```
*.html              one file per page
css/style.css       custom styles and animations
js/config.js        API URL, escaping and money helpers
js/api.js           API service: fetch with JSON + cookies, login guard, alerts
js/cartStore.js     cart kept in localStorage until the order is placed
js/nav.js           navbar for guests, customers and admins
js/countdown.js     bonus: release countdown; time left comes from the server,
                    counted down with performance.now() (not the device clock)
js/<page>.js        logic for each page
images/             SVG food illustrations
```
