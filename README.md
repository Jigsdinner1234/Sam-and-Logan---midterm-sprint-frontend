# Flight Directory frontend

A standalone, dependency-free web interface for the Spring Boot API. It includes
an airport-selectable arrivals/departures board and supports creating, viewing,
editing, and deleting cities, airports, passengers, aircraft, airlines, gates,
and flights.

## Run locally

1. Start the API from the backend repository with `mvn spring-boot:run`.
2. From this directory, start the included static web server:

   ```powershell
   node server.js
   ```

3. Open `http://127.0.0.1:5173` and connect to `http://localhost:8080`.

The API allows browser requests from `localhost:5173` and `127.0.0.1:5173`.
If the frontend is hosted on another origin, configure the API's CORS allowlist
for that origin before connecting.

This directory is a separate local Git repository from the backend. Add a
GitHub remote after creating a frontend repository, then push this repository
independently.
