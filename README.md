# Flightdeck frontend

A React dashboard for the Spring Boot flight operations API. The interface
includes an airport arrivals/departures board and create, view, edit, and delete
workflows for cities, airports, passengers, aircraft, airlines, gates, and
flights.

## Run locally

1. Start the backend API from its project root. It uses the existing file-backed
   H2 database by default; there is no separate database server to start.

   ```powershell
   mvn spring-boot:run
   ```

2. From this directory, install dependencies and start the frontend:

   ```powershell
   npm install
   npm run dev
   ```

3. Open the URL printed by Vite (currently `http://127.0.0.1:5174` because port
   5173 is occupied). The dashboard connects to
   `http://localhost:8080` by default; change the API address in the top bar if
   needed.

The API allows browser requests from ports 5173 and 5174 on `localhost` and
`127.0.0.1`.
If the frontend is hosted on another origin, configure the API's CORS allowlist
for that origin before connecting.

## Production build

```powershell
npm run build
```

The generated site is written to `dist/`.
