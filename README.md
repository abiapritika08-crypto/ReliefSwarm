# ReliefSwarm

AI-powered disaster response and relief supply chain command platform for Hyderabad. Six specialized rule-based server agents coordinate flood hazard detection, depot inventory matching, relief order creation, operator approval, fleet dispatch, and flood-avoiding routing in real time over WebSockets.

## Features

- **Real-time Hyderabad Command Map** (React-Leaflet + OpenStreetMap): Displays 3 relief warehouses, 4 emergency shelters, 5 fleet vehicles, active flood zones, blocked road corridors, and computed flood-bypass routes.
- **Specialized Rule-Based Agents**:
  - **Weather Agent**: Pulls live Hyderabad weather from Open-Meteo (no API key required) and activates flash-flood hazard zones during storm simulation.
  - **Inventory Agent**: Scans all 3 depots (`water`, `food`, `medicine`, `blankets`), matches nearest available supply, reserves stock, and deducts inventory upon delivery.
  - **Procurement Agent**: Converts shelter critical shortages into structured relief orders.
  - **Coordinator Agent**: Enforces sequential execution and pauses for explicit operator **Approve** / **Reject** confirmation.
  - **Fleet Agent**: Assigns the nearest available truck and streams live position updates along the route.
  - **Routing Agent**: Queries OpenRouteService (`avoid_polygons`) using `ORS_API_KEY` when configured, or falls back to a Hyderabad road-graph flood-avoidance router (`mock`).
- **Gemini Decision Briefings**: Uses server-side `@google/genai` (`GEMINI_API_KEY`) strictly to explain agent decisions in plain English (with deterministic `mock` fallback if unavailable).
- **Live WebSocket Sync**: `/ws` broadcasts the full application state after every state transition and vehicle movement tick.

## Local Run Steps

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables (optional)**

   Copy `.env.example` to `.env` if running locally with optional API keys:

   ```bash
   cp .env.example .env
   ```

   - `GEMINI_API_KEY`: Optional server-side key for Gemini decision explanations (falls back to `mock` explanations if omitted).
   - `ORS_API_KEY`: Optional server-side OpenRouteService key for live polygon-avoiding driving routes (falls back to `mock` Hyderabad detour routing if omitted).
   - Open-Meteo weather requires no API key (falls back to `mock` if offline).

3. **Start the development server**

   ```bash
   npm run dev
   ```

   Open `http://localhost:3000` in your browser.

4. **Build and run in production**

   ```bash
   npm run build
   NODE_ENV=production npm start
   ```

## API & WebSocket Endpoints

- `GET /api/state` — Returns full current `SwarmState`
- `POST /api/simulate/flood` — Triggers flood hazard, road closures, shelter distress, inventory match, and pending order
- `POST /api/orders/:id/approve` — Approves pending order, assigns nearest truck, computes safe route, and starts live delivery
- `POST /api/orders/:id/reject` — Rejects pending order, releases reserved stock, and sends no truck
- `POST /api/orders/:id/explain` — Refreshes Gemini briefing for an order
- `POST /api/simulate/reset` — Restores baseline Hyderabad state
- `WS /ws` — Streams full `SwarmState` JSON after every change
