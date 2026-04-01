# ⚡ NewsFlow — Real-Time News Aggregator

A premium, fully-functional news aggregator web application with modern UI/UX design.

## 📁 Project Structure

```
news/
├── backend/
│   ├── server.js          # Express API server
│   ├── package.json       # Node.js dependencies
│   ├── .env               # Environment variables (API key)
│   └── .env.example       # Example env file
├── frontend/
│   ├── index.html          # Main HTML page
│   ├── css/
│   │   └── style.css       # Complete design system
│   └── js/
│       └── app.js          # Application logic
├── .gitignore
└── README.md
```

## 🚀 Getting Started

### 1. Get a NewsAPI Key
- Go to [https://newsapi.org](https://newsapi.org)
- Sign up for a free account
- Copy your API key

### 2. Configure Environment
Open `backend/.env` and replace the placeholder:
```
PORT=5000
NEWS_API_KEY=your_actual_api_key_here
```

### 3. Install Dependencies
```bash
cd backend
npm install
```

### 4. Start the Server
```bash
node server.js
```

### 5. Open the App
Visit [http://localhost:5000](http://localhost:5000) in your browser.

## ✨ Features

| Feature | Description |
|---------|-------------|
| 🔥 Trending Section | Top trending stories displayed as hero cards |
| 📂 Category Filtering | General, Sports, Technology, Business, Health, Science, Entertainment |
| 🔍 Search | Debounced real-time search across all news articles |
| 🌙 Dark/Light Mode | Smooth theme toggle with localStorage persistence |
| 💾 Save Favorites | Bookmark articles, stored in localStorage |
| 📄 Pagination | Full pagination with page numbers |
| 🎨 Premium UI | Glassmorphism, gradients, animations, micro-interactions |
| 📱 Responsive | Fully responsive from mobile to desktop |
| ⚡ Caching | Server-side 5-minute cache for API responses |
| 🛡️ Rate Limiting | Express rate limiter (100 req / 15 min) |
| ❌ Error Handling | Beautiful error and empty state UIs |
| 🔔 Toast Notifications | Elegant notifications for user actions |
| 📅 Date Formatting | Relative time display ("2h ago", "3d ago") |

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/top-headlines` | Fetch top headlines by country & category |
| GET | `/api/search?q=keyword` | Search news articles |
| GET | `/api/trending` | Fetch trending news |

### Query Parameters
- `country` — Country code (default: `in`)
- `category` — News category (default: `general`)
- `page` — Page number (default: `1`)
- `pageSize` — Articles per page (default: `12`)
- `q` — Search query (for `/api/search`)
- `sortBy` — Sort order (default: `publishedAt`)

## 🌐 Deployment

### Frontend (Vercel)
1. Push `frontend/` folder to a GitHub repo
2. Import on [vercel.com](https://vercel.com)
3. Set root directory to `frontend`
4. Update `API_BASE` in `app.js` to your backend URL

### Backend (Render / Railway)
1. Push `backend/` folder to a GitHub repo
2. Import on [render.com](https://render.com) or [railway.app](https://railway.app)
3. Set environment variable `NEWS_API_KEY`
4. Set start command: `node server.js`

## 🛠️ Tech Stack

- **Frontend**: HTML5, CSS3 (custom design system), Vanilla JavaScript
- **Backend**: Node.js, Express.js
- **API**: NewsAPI.org
- **HTTP Client**: Axios (server-side)
- **Security**: CORS, Rate Limiting, Environment Variables
- **Fonts**: Inter, Space Grotesk (Google Fonts)
- **Icons**: Font Awesome 6

## ⌨️ Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `/` | Focus search bar |
| `Esc` | Close favorites drawer |
