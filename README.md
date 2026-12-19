# DineFlow
Needs Node 18+ and MongoDB (or put an Atlas link in server/.env as MONGO_URI).

1. `cd server && npm install && npm start`
2. `cd client && npm install && npm run dev`
3. Open http://localhost:5173

Logins (password demo123): admin@dineflow.com, waiter@dineflow.com, kitchen@dineflow.com
Use a private window for a second role.

## Table QR ordering

Sign in as admin, open **Dashboard → Management → Tables**, and use **QR code** beside a table to download or print its unique code. Guests scan it with their phone camera to open the existing menu, order for that table, and follow order status in the browser. QR orders appear in the existing kitchen, waiter, admin, and billing workflows.

For phone testing on the same Wi-Fi, run Vite with `npm run dev -- --host 0.0.0.0` and open the app on the computer using its LAN address (not `localhost`). The QR code uses the origin of the admin page, so the scanned phone can reach the same app.
## Project Demo Video

Click below to watch the project demonstration:

[Watch Demo Video](https://drive.google.com/file/d/1nJXsvziou3RY7cO9sRDZRw-poej3Iwzh/view?usp=sharing)
