# Flightdeck frontend

A React dashboard for the Spring Boot flight operations API. The interface
includes an airport arrivals/departures board and create, view, edit, and delete
workflows for cities, airports, passengers, aircraft, airlines, gates, and
flights.

## Run locally

1. Start PostgreSQL, then start the backend API from its project root. Configure
   `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, and
   `SPRING_DATASOURCE_PASSWORD` in the backend environment; see the backend
   repository README for PostgreSQL setup.

   ```powershell
   mvn spring-boot:run
   ```

2. From this directory, install dependencies and start the frontend:

   ```powershell
   npm install
   npm run dev
   ```

3. Open `http://127.0.0.1:5173`. The dashboard connects to
   `http://localhost:8080` by default; change the API address in the top bar if
   needed.

The API allows browser requests from `localhost:5173` and `127.0.0.1:5173`.
If the frontend is hosted on another origin, configure the API's CORS allowlist
for that origin before connecting.

## Production build

```powershell
npm run build
```

The generated site is written to `dist/`.
