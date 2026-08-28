# UrbanCool AI — Geospatial Heat Mitigation Simulator

UrbanCool AI is a geospatial, mobile-first web application designed to help city planners, municipalities, and citizens identify urban heat stress hotspots, analyze local temperature drivers, and run real-time scenario-based cooling simulations.

---

## 📸 Application Screenshots

### 3D Globe Landing View
![UrbanCool AI 3D Globe Landing View](docs/images/globe_view.png)

### 2D Urban Heatmap & Zone Analytics
![2D Urban Heatmap View](docs/images/heatmap_view.png)

### AI Cooling Scenario Simulator
![AI Cooling Simulator Drawer](docs/images/simulator_view.png)

---

## 🚀 Key Features

1. **Interactive Hotspot Mapping:** A responsive, touch-friendly `Leaflet.js` map overlaying real-time thermal hotspots of a selected city (e.g., Gachibowli and Madhapur in Hyderabad).
2. **Cooling Scenario Simulator:** Interactive slider controls allowing users to adjust vegetation cover (NDVI), roof reflectivity (Albedo), and water bodies in a targeted neighborhood.
3. **Physics-Informed ML Backend:** A Python FastAPI backend with a mathematical regression engine that estimates Land Surface Temperature (LST) reduction in real-time, dynamically updating the map heatmap colors.
4. **AI Voice & RAG Assistant:** An integrated Web Speech API microphone interface connected to a LangChain vector retrieval system to answer urban planning policy and heat mitigation questions.

---

## 🛠️ Tech Stack

*   **Frontend:** React (Vite) + Tailwind CSS + Leaflet.js + JavaScript
*   **Backend:** FastAPI (Python) + LangChain (Gemini API)
*   **Database:** SQLite (SQLAlchemy)

---

## 📂 Repository Structure

```text
urbancool/
├── frontend/             # React Frontend
│   ├── src/
│   │   ├── components/   # Interactive Map, Sliders Drawer, Voice AI Panel
│   │   ├── App.jsx       
│   │   └── index.css     # Glassmorphic and animations styling
│   └── package.json
└── backend/              # Python FastAPI Backend
    ├── app/
    │   ├── main.py       # API router, speech endpoints, and CORS config
    │   ├── assistant.py  # LangChain RAG & document processing
    │   └── models.py     # SQLite schemas and database seeding
    ├── knowledge_base/   # Manuals and policy guides for RAG
    └── requirements.txt  
```

---

## 💻 Local Setup & Installation

### Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Create a virtual environment and activate it:
   ```bash
   python -m venv venv
   # On Windows:
   venv\Scripts\activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Set your API keys in a `.env` file:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   ```
5. Start the FastAPI server (broadcasting to the local network):
   ```bash
   uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
   ```

### Frontend Setup
1. Navigate to the frontend directory:
   ```bash
   cd ../frontend
   ```
2. Install npm packages:
   ```bash
   npm install
   ```
3. Run the development server (broadcasting to the local network):
   ```bash
   npm run dev -- --host
   ```
4. Open the displayed local IP address (e.g., `http://192.168.1.15:5173`) on your mobile browser.
