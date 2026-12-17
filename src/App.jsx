import React, { useCallback, useEffect, useMemo, useState } from "react";

const initialApiUrl = "http://localhost:8080";

const entities = {
  cities: {
    label: "Cities",
    singular: "city",
    icon: "C",
    path: "/api/cities",
    columns: [
      { label: "City", render: (row) => row.name, primary: true },
      { label: "State / province", render: (row) => row.state },
      { label: "Population", render: (row) => Number(row.population).toLocaleString() },
      {
        label: "Airports",
        render: (row, records) =>
          relatedNames(records, "airports", row.airportIds, (item) => item.code),
      },
      {
        label: "Passengers",
        render: (row, records) =>
          relatedNames(
            records,
            "passengers",
            row.passengerIds,
            (item) => `${item.firstName} ${item.lastName}`,
          ),
      },
    ],
    fields: [
      { name: "name", label: "City name", type: "text", required: true },
      { name: "state", label: "State / province", type: "text", required: true },
      {
        name: "population",
        label: "Population",
        type: "number",
        min: 0,
        required: true,
      },
    ],
  },
  airports: {
    label: "Airports",
    singular: "airport",
    icon: "A",
    path: "/api/airports",
    columns: [
      { label: "Airport", render: (row) => row.name, primary: true },
      { label: "Code", render: (row) => row.code, badge: true },
      {
        label: "City",
        render: (row, records) =>
          findById(records, "cities", row.cityId, (city) => `${city.name}, ${city.state}`),
      },
      {
        label: "Aircraft",
        render: (row, records) =>
          relatedNames(records, "aircraft", row.aircraftIds, (item) => item.type),
      },
    ],
    fields: [
      { name: "name", label: "Airport name", type: "text", required: true },
      { name: "code", label: "Airport code", type: "text", required: true },
      { name: "cityId", label: "City", type: "select", source: "cities", required: true },
      { name: "aircraftIds", label: "Aircraft", type: "many", source: "aircraft" },
    ],
  },
  passengers: {
    label: "Passengers",
    singular: "passenger",
    icon: "P",
    path: "/api/passengers",
    columns: [
      {
        label: "Passenger",
        render: (row) => `${row.firstName} ${row.lastName}`,
        primary: true,
      },
      { label: "Phone", render: (row) => row.phoneNumber },
      {
        label: "City",
        render: (row, records) =>
          findById(records, "cities", row.cityId, (city) => `${city.name}, ${city.state}`),
      },
      {
        label: "Aircraft",
        render: (row, records) =>
          relatedNames(records, "aircraft", row.aircraftIds, (item) => item.type),
      },
    ],
    fields: [
      { name: "firstName", label: "First name", type: "text", required: true },
      { name: "lastName", label: "Last name", type: "text", required: true },
      { name: "phoneNumber", label: "Phone number", type: "tel", required: true },
      { name: "cityId", label: "City", type: "select", source: "cities", required: true },
      { name: "aircraftIds", label: "Aircraft", type: "many", source: "aircraft" },
    ],
  },
  aircraft: {
    label: "Aircraft",
    singular: "aircraft",
    icon: "F",
    path: "/api/aircraft",
    columns: [
      { label: "Aircraft type", render: (row) => row.type, primary: true },
      { label: "Airline", render: (row) => row.airlineName },
      {
        label: "Capacity",
        render: (row) => `${Number(row.numberOfPassengers).toLocaleString()} seats`,
      },
      {
        label: "Airports",
        render: (row, records) =>
          relatedNames(records, "airports", row.airportIds, (item) => item.code),
      },
    ],
    fields: [
      { name: "type", label: "Aircraft type", type: "text", required: true },
      { name: "airlineName", label: "Airline", type: "text", required: true },
      {
        name: "numberOfPassengers",
        label: "Passenger capacity",
        type: "number",
        min: 0,
        required: true,
      },
      { name: "passengerIds", label: "Passengers", type: "many", source: "passengers" },
      { name: "airportIds", label: "Airports", type: "many", source: "airports" },
    ],
  },
  airlines: {
    label: "Airlines",
    singular: "airline",
    icon: "L",
    path: "/api/airlines",
    columns: [
      { label: "Airline", render: (row) => row.name, primary: true },
      { label: "Code", render: (row) => row.code, badge: true },
    ],
    fields: [
      { name: "name", label: "Airline name", type: "text", required: true },
      { name: "code", label: "Airline code", type: "text", required: true },
    ],
  },
  gates: {
    label: "Gates",
    singular: "gate",
    icon: "G",
    path: "/api/gates",
    columns: [
      { label: "Gate", render: (row) => row.gateNumber, primary: true },
      { label: "Terminal", render: (row) => row.terminal },
      {
        label: "Airport",
        render: (row, records) =>
          findById(records, "airports", row.airportId, (airport) => airport.code),
        badge: true,
      },
    ],
    fields: [
      { name: "gateNumber", label: "Gate number", type: "text", required: true },
      { name: "terminal", label: "Terminal", type: "text", required: true },
      {
        name: "airportId",
        label: "Airport",
        type: "select",
        source: "airports",
        required: true,
      },
    ],
  },
  flights: {
    label: "Flights",
    singular: "flight",
    icon: "✈",
    path: "/api/flights",
    columns: [
      { label: "Flight", render: (row) => row.flightNumber, primary: true },
      { label: "Direction", render: (row) => row.direction, badge: true },
      { label: "Scheduled", render: (row) => formatFlightTime(row.scheduledTime) },
      { label: "Airline", render: (row) => `${row.airlineName} (${row.airlineCode})` },
      {
        label: "Airport",
        render: (row, records) =>
          findById(records, "airports", row.airportId, (airport) => airport.code),
        badge: true,
      },
      { label: "Gate", render: (row) => `${row.gateNumber} · ${row.terminal}` },
      { label: "Status", render: (row) => row.status, status: true },
    ],
    fields: [
      { name: "flightNumber", label: "Flight number", type: "text", required: true },
      {
        name: "direction",
        label: "Direction",
        type: "select",
        options: ["ARRIVAL", "DEPARTURE"],
        required: true,
      },
      {
        name: "scheduledTime",
        label: "Scheduled time",
        type: "datetime-local",
        required: true,
      },
      { name: "status", label: "Status", type: "text", required: true },
      {
        name: "airportId",
        label: "Airport",
        type: "select",
        source: "airports",
        required: true,
      },
      {
        name: "airlineId",
        label: "Airline",
        type: "select",
        source: "airlines",
        required: true,
      },
      {
        name: "gateId",
        label: "Gate",
        type: "select",
        source: "gates",
        required: true,
      },
    ],
  },
};

const emptyRecords = Object.fromEntries(
  Object.keys(entities).map((entity) => [entity, []]),
);

function relatedNames(records, entity, ids, labelFor) {
  const names = (ids || [])
    .map((id) => records[entity].find((item) => item.id === id))
    .filter(Boolean)
    .map(labelFor);
  return names.length ? names.join(", ") : "—";
}

function findById(records, entity, id, labelFor) {
  const record = records[entity].find((item) => item.id === id);
  return record ? labelFor(record) : "—";
}

function formatFlightTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      });
}

function recordLabel(entity, record) {
  if (entity === "cities") return `${record.name}, ${record.state}`;
  if (entity === "airports") return `${record.name} (${record.code})`;
  if (entity === "passengers") return `${record.firstName} ${record.lastName}`;
  if (entity === "airlines") return `${record.name} (${record.code})`;
  if (entity === "gates") return `${record.gateNumber} · ${record.terminal}`;
  if (entity === "aircraft") return `${record.type} — ${record.airlineName}`;
  return record.flightNumber;
}

function optionLabel(entity, record) {
  if (entity === "cities") return `${record.name}, ${record.state}`;
  if (entity === "airports") return `${record.name} (${record.code})`;
  if (entity === "passengers") return `${record.firstName} ${record.lastName}`;
  if (entity === "airlines") return `${record.name} (${record.code})`;
  if (entity === "gates") return `${record.gateNumber} · ${record.terminal}`;
  return `${record.type} — ${record.airlineName}`;
}

async function request(apiUrl, path, options = {}) {
  let response;
  try {
    response = await fetch(`${apiUrl.replace(/\/+$/, "")}${path}`, {
      ...options,
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
    });
  } catch (error) {
    throw new Error(
      error instanceof Error && error.message === "Failed to fetch"
        ? "Unable to reach the API. Check the address and make sure the server is running."
        : error.message,
    );
  }

  if (response.status === 204) return null;

  const responseText = await response.text();
  let data = null;
  if (responseText) {
    try {
      data = JSON.parse(responseText);
    } catch {
      data = { detail: responseText };
    }
  }

  if (!response.ok) {
    throw new Error(
      data?.detail || data?.message || `Request failed with status ${response.status}.`,
    );
  }
  return data;
}

async function fetchCities(apiUrl) {
  const firstPage = await request(apiUrl, "/api/cities?page=0&size=100");
  const cities = [...(firstPage.content || [])];
  for (let page = 1; page < firstPage.totalPages; page += 1) {
    const nextPage = await request(apiUrl, `/api/cities?page=${page}&size=100`);
    cities.push(...(nextPage.content || []));
  }
  return cities;
}

async function fetchRecords(apiUrl) {
  const [cities, airports, passengers, aircraft, airlines, gates, flights] =
    await Promise.all([
      fetchCities(apiUrl),
      request(apiUrl, "/api/airports"),
      request(apiUrl, "/api/passengers"),
      request(apiUrl, "/api/aircraft"),
      request(apiUrl, "/api/airlines"),
      request(apiUrl, "/api/gates"),
      request(apiUrl, "/api/flights"),
    ]);

  return { cities, airports, passengers, aircraft, airlines, gates, flights };
}

function App() {
  const [apiUrl, setApiUrl] = useState(initialApiUrl);
  const [draftApiUrl, setDraftApiUrl] = useState(initialApiUrl);
  const [records, setRecords] = useState(emptyRecords);
  const [activeEntity, setActiveEntity] = useState("flights");
  const [selectedAirportId, setSelectedAirportId] = useState("");
  const [airportFlights, setAirportFlights] = useState([]);
  const [boardLoading, setBoardLoading] = useState(false);
  const [boardError, setBoardError] = useState("");
  const [connectionStatus, setConnectionStatus] = useState("Connecting");
  const [message, setMessage] = useState(null);
  const [formState, setFormState] = useState(null);
  const [search, setSearch] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);

  const activeConfig = entities[activeEntity];
  const activeRecords = records[activeEntity];

  const refreshRecords = useCallback(async () => {
    setConnectionStatus("Connecting");
    try {
      const updatedRecords = await fetchRecords(apiUrl);
      setRecords(updatedRecords);
      setSelectedAirportId((current) => {
        if (updatedRecords.airports.some((airport) => String(airport.id) === current)) {
          return current;
        }
        return updatedRecords.airports[0] ? String(updatedRecords.airports[0].id) : "";
      });
      setConnectionStatus("Connected");
    } catch (error) {
      setConnectionStatus("Connection failed");
      setMessage({
        type: "error",
        text: `Could not load directory data: ${error.message}`,
      });
    }
  }, [apiUrl]);

  useEffect(() => {
    refreshRecords();
  }, [refreshRecords, refreshVersion]);

  useEffect(() => {
    if (!selectedAirportId) {
      setAirportFlights([]);
      setBoardError("");
      return undefined;
    }

    let active = true;
    setBoardLoading(true);
    setBoardError("");
    request(apiUrl, `/api/airports/${selectedAirportId}/flights`)
      .then((flights) => {
        if (active) setAirportFlights(flights || []);
      })
      .catch((error) => {
        if (active) setBoardError(error.message);
      })
      .finally(() => {
        if (active) setBoardLoading(false);
      });

    return () => {
      active = false;
    };
  }, [apiUrl, selectedAirportId, refreshVersion]);

  const filteredRecords = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    if (!normalizedSearch) return activeRecords;
    return activeRecords.filter((record) =>
      JSON.stringify(record).toLowerCase().includes(normalizedSearch),
    );
  }, [activeRecords, search]);

  async function handleConnect(event) {
    event.preventDefault();
    const nextUrl = draftApiUrl.trim().replace(/\/+$/, "");
    if (!nextUrl) return;
    setFormState(null);
    setMessage(null);
    setApiUrl(nextUrl);
  }

  function openForm(record = null) {
    setMessage(null);
    setFormState({ record });
  }

  async function handleSave(values) {
    const config = entities[activeEntity];
    const editingId = formState?.record?.id;
    const method = editingId ? "PUT" : "POST";
    const endpoint = editingId ? `${config.path}/${editingId}` : config.path;
    try {
      await request(apiUrl, endpoint, {
        method,
        body: JSON.stringify(values),
      });
      setFormState(null);
      setMessage({
        type: "success",
        text: `${capitalize(config.singular)} ${editingId ? "updated" : "created"} successfully.`,
      });
      setRefreshVersion((version) => version + 1);
    } catch (error) {
      setMessage({
        type: "error",
        text: `Could not save ${config.singular}: ${error.message}`,
      });
    }
  }

  async function handleDelete(record) {
    const config = entities[activeEntity];
    if (!window.confirm(`Delete ${recordLabel(activeEntity, record)}?`)) return;
    try {
      await request(apiUrl, `${config.path}/${record.id}`, { method: "DELETE" });
      setMessage({
        type: "success",
        text: `${capitalize(config.singular)} deleted successfully.`,
      });
      setRefreshVersion((version) => version + 1);
    } catch (error) {
      setMessage({
        type: "error",
        text: `Could not delete ${config.singular}: ${error.message}`,
      });
    }
  }

  function selectEntity(entity) {
    setActiveEntity(entity);
    setFormState(null);
    setSearch("");
    setMessage(null);
  }

  const selectedAirport = records.airports.find(
    (airport) => String(airport.id) === selectedAirportId,
  );
  const arrivals = airportFlights.filter((flight) => flight.direction === "ARRIVAL");
  const departures = airportFlights.filter((flight) => flight.direction === "DEPARTURE");

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" aria-label="Flightdeck home">
          <span className="brand-mark" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </span>
          <span className="brand-name">flightdeck</span>
        </a>

        <div className="sidebar-label">WORKSPACE</div>
        <div className="nav-section">
          <div className="nav-section-title">OPERATIONS</div>
          {Object.entries(entities).map(([key, config]) => (
            <button
              className={`nav-item${activeEntity === key ? " is-active" : ""}`}
              key={key}
              onClick={() => selectEntity(key)}
              type="button"
            >
              <span className={`nav-icon nav-icon-${key}`} aria-hidden="true">
                {config.icon}
              </span>
              <span>{config.label}</span>
              {key === "flights" && (
                <span className="nav-count">{records.flights.length}</span>
              )}
            </button>
          ))}
        </div>

        <div className="sidebar-spacer" />
        <div className="sidebar-footer">
          <span className={`connection-dot connection-dot-${statusClass(connectionStatus)}`} />
          <div className="sidebar-footer-copy">
            <strong>API connection</strong>
            <span>{connectionStatus}</span>
          </div>
          <button
            className="icon-button refresh-button"
            type="button"
            aria-label="Refresh data"
            title="Refresh data"
            onClick={() => setRefreshVersion((version) => version + 1)}
          >
            ↻
          </button>
        </div>
        <div className="sidebar-credit">MIDTERM SPRINT · 2026</div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            <span>Workspace</span>
            <span className="breadcrumb-divider">/</span>
            <strong>{activeConfig.label}</strong>
          </div>
          <form className="connection-form" onSubmit={handleConnect}>
            <span className={`connection-dot connection-dot-${statusClass(connectionStatus)}`} />
            <label className="sr-only" htmlFor="api-url">
              API address
            </label>
            <input
              id="api-url"
              type="url"
              value={draftApiUrl}
              onChange={(event) => setDraftApiUrl(event.target.value)}
              aria-describedby="connection-state"
            />
            <button className="connect-button" type="submit">
              Connect
            </button>
            <span id="connection-state" className="sr-only" role="status">
              {connectionStatus}
            </span>
          </form>
        </header>

        <div className="page-content">
          <section className="welcome-row">
            <div>
              <div className="eyebrow">AIRPORT OPERATIONS</div>
              <h1>Good day, team <span aria-hidden="true">✦</span></h1>
              <p>Here&apos;s what&apos;s happening across your flight network.</p>
            </div>
            <div className="date-chip">
              <span className="date-chip-dot" />
              LIVE OVERVIEW
            </div>
          </section>

          <section className="stats-grid" aria-label="Directory overview">
            <StatCard
              label="Scheduled flights"
              value={records.flights.length}
              detail="Across all airports"
              icon="↗"
              tone="mint"
            />
            <StatCard
              label="Airports"
              value={records.airports.length}
              detail="In your network"
              icon="⌖"
              tone="blue"
            />
            <StatCard
              label="Passengers"
              value={records.passengers.length}
              detail="In the directory"
              icon="◉"
              tone="amber"
            />
            <StatCard
              label="Airlines"
              value={records.airlines.length}
              detail="Operating partners"
              icon="✳"
              tone="violet"
            />
          </section>

          <FlightBoard
            airports={records.airports}
            selectedAirportId={selectedAirportId}
            selectedAirport={selectedAirport}
            onAirportChange={setSelectedAirportId}
            arrivals={arrivals}
            departures={departures}
            loading={boardLoading}
            error={boardError}
          />

          <section className="directory-panel">
            <div className="directory-heading">
              <div>
                <div className="eyebrow">YOUR NETWORK</div>
                <div className="directory-title-row">
                  <h2>{activeConfig.label}</h2>
                  <span className="record-count">{activeRecords.length}</span>
                </div>
                <p>Manage your {activeConfig.label.toLowerCase()} and keep everything in sync.</p>
              </div>
              <button
                className="button button-primary"
                type="button"
                onClick={() => openForm()}
              >
                <span aria-hidden="true">＋</span> Add {activeConfig.singular}
              </button>
            </div>

            {message && (
              <div className={`message message-${message.type}`} role="status">
                <span className="message-symbol" aria-hidden="true">
                  {message.type === "error" ? "!" : "✓"}
                </span>
                <span>{message.text}</span>
                <button
                  type="button"
                  className="message-close"
                  aria-label="Dismiss message"
                  onClick={() => setMessage(null)}
                >
                  ×
                </button>
              </div>
            )}

            {formState && (
              <RecordForm
                key={`${activeEntity}-${formState.record?.id ?? "new"}`}
                entity={activeEntity}
                config={activeConfig}
                records={records}
                record={formState.record}
                onCancel={() => setFormState(null)}
                onSubmit={handleSave}
              />
            )}

            <div className="table-toolbar">
              <div className="table-toolbar-copy">
                <strong>All {activeConfig.label.toLowerCase()}</strong>
                <span>{filteredRecords.length} records</span>
              </div>
              <label className="search-field">
                <span className="search-icon" aria-hidden="true">⌕</span>
                <span className="sr-only">Search {activeConfig.label.toLowerCase()}</span>
                <input
                  type="search"
                  placeholder="Search records..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
                <kbd>/</kbd>
              </label>
            </div>

            <DirectoryTable
              entity={activeEntity}
              config={activeConfig}
              records={records}
              rows={filteredRecords}
              isSearching={Boolean(search.trim())}
              onEdit={openForm}
              onDelete={handleDelete}
              onCreate={() => openForm()}
            />
            <div className="table-footer">
              <span>
                Showing <strong>{filteredRecords.length}</strong> of{" "}
                <strong>{activeRecords.length}</strong> records
              </span>
              <span className={`footer-status footer-status-${statusClass(connectionStatus)}`}>
                <span className="connection-dot" />
                {connectionStatus}
              </span>
            </div>
          </section>

          <footer className="page-footer">
            <span>Flightdeck Operations</span>
            <span>Changes are saved directly to your connected API.</span>
          </footer>
        </div>
      </main>
    </div>
  );
}

function StatCard({ label, value, detail, icon, tone }) {
  return (
    <article className="stat-card">
      <div className={`stat-icon stat-icon-${tone}`} aria-hidden="true">{icon}</div>
      <div className="stat-copy">
        <span className="stat-label">{label}</span>
        <div className="stat-value">{value.toLocaleString()}</div>
        <span className="stat-detail">{detail}</span>
      </div>
      <span className="stat-trend" aria-hidden="true">↗</span>
    </article>
  );
}

function FlightBoard({
  airports,
  selectedAirportId,
  selectedAirport,
  onAirportChange,
  arrivals,
  departures,
  loading,
  error,
}) {
  return (
    <section className="flight-board">
      <div className="flight-board-heading">
        <div className="board-heading-copy">
          <div className="board-icon" aria-hidden="true">✈</div>
          <div>
            <div className="eyebrow">REAL-TIME OVERVIEW</div>
            <h2>Flight schedule</h2>
          </div>
        </div>
        <div className="board-controls">
          {selectedAirport && (
            <span className="airport-code">{selectedAirport.code}</span>
          )}
          <label className="sr-only" htmlFor="board-airport">Select airport</label>
          <select
            id="board-airport"
            value={selectedAirportId}
            disabled={!airports.length}
            onChange={(event) => onAirportChange(event.target.value)}
          >
            {airports.length ? (
              airports.map((airport) => (
                <option key={airport.id} value={airport.id}>
                  {airport.name} ({airport.code})
                </option>
              ))
            ) : (
              <option value="">No airports available</option>
            )}
          </select>
        </div>
      </div>
      <div className="board-subheading">
        <span>
          {selectedAirport
            ? `${selectedAirport.name} · ${arrivals.length} arrivals, ${departures.length} departures`
            : "Add an airport to see its schedule"}
        </span>
        {loading && <span className="loading-label"><span /> Updating schedule</span>}
      </div>
      {error && <div className="board-error" role="status">{error}</div>}
      <div className="board-columns">
        <FlightList title="Arrivals" flights={arrivals} direction="arrival" loading={loading} />
        <FlightList title="Departures" flights={departures} direction="departure" loading={loading} />
      </div>
    </section>
  );
}

function FlightList({ title, flights, direction, loading }) {
  return (
    <section className="flight-list" aria-label={title}>
      <div className="flight-list-title">
        <span className={`direction-indicator direction-${direction}`} />
        <h3>{title}</h3>
        <span className="flight-list-count">{flights.length}</span>
      </div>
      <div className="flight-table-wrap">
        <table className="flight-table">
          <thead>
            <tr>
              <th>Time</th>
              <th>Flight</th>
              <th>Airline</th>
              <th>Gate</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {flights.length ? (
              flights.map((flight) => (
                <tr key={flight.id}>
                  <td>{formatFlightTime(flight.scheduledTime)}</td>
                  <td className="flight-number">{flight.flightNumber}</td>
                  <td>{flight.airlineCode || flight.airlineName}</td>
                  <td>{flight.gateNumber}</td>
                  <td>
                    <span className={`flight-status ${statusTone(flight.status)}`}>
                      <span />
                      {flight.status}
                    </span>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="5" className="flight-empty">
                  {loading ? "Loading schedule..." : "No scheduled flights"}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function DirectoryTable({
  entity,
  config,
  records,
  rows,
  isSearching,
  onEdit,
  onDelete,
  onCreate,
}) {
  if (!rows.length) {
    return (
      <div className="empty-directory">
        <div className="empty-illustration" aria-hidden="true">✈</div>
        <h3>
          {isSearching
            ? "No matching records"
            : entity === "flights"
              ? "No flights to show"
              : `No ${config.label.toLowerCase()} found`}
        </h3>
        <p>
          {isSearching
            ? "Try a different search, or clear the search field."
            : `Add a ${config.singular} to get your directory started.`}
        </p>
        {!isSearching && (
          <button className="button button-secondary" type="button" onClick={onCreate}>
            <span aria-hidden="true">＋</span> Add {config.singular}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="directory-table-wrap">
      <table className="directory-table">
        <thead>
          <tr>
            {config.columns.map((column) => <th key={column.label}>{column.label}</th>)}
            <th className="actions-heading">Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((record) => (
            <tr key={record.id}>
              {config.columns.map((column) => {
                const value = column.render(record, records);
                return (
                  <td key={column.label}>
                    {column.status ? (
                      <span className={`flight-status ${statusTone(value)}`}><span />{value}</span>
                    ) : column.badge ? (
                      <span className="cell-badge">{value}</span>
                    ) : (
                      <span className={column.primary ? "primary-cell" : ""}>{value || "—"}</span>
                    )}
                  </td>
                );
              })}
              <td>
                <div className="row-actions">
                  <button
                    className="row-action"
                    type="button"
                    onClick={() => onEdit(record)}
                    aria-label={`Edit ${recordLabel(entity, record)}`}
                  >
                    Edit
                  </button>
                  <button
                    className="row-action row-action-delete"
                    type="button"
                    onClick={() => onDelete(record)}
                    aria-label={`Delete ${recordLabel(entity, record)}`}
                  >
                    Delete
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RecordForm({ entity, config, records, record, onCancel, onSubmit }) {
  const [values, setValues] = useState(() => {
    const initial = {};
    for (const field of config.fields) {
      const value = record?.[field.name];
      initial[field.name] =
        field.type === "datetime-local" && value
          ? value.slice(0, 16)
          : value ?? (field.type === "many" ? [] : "");
    }
    return initial;
  });
  const [saving, setSaving] = useState(false);

  function updateField(name, value) {
    setValues((current) => ({ ...current, [name]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    const payload = {};
    for (const field of config.fields) {
      const value = values[field.name];
      if (field.type === "many") {
        payload[field.name] = value.map(Number);
      } else if (field.type === "number") {
        payload[field.name] = Number(value);
      } else if (field.type === "select" && field.source) {
        payload[field.name] = Number(value);
      } else if (typeof value === "string") {
        payload[field.name] = value.trim();
      } else {
        payload[field.name] = value;
      }
    }
    try {
      await onSubmit(payload);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="record-form" onSubmit={submit}>
      <div className="form-top">
        <div>
          <div className="eyebrow">{record ? "UPDATE DIRECTORY" : "NEW DIRECTORY ENTRY"}</div>
          <h3>{record ? "Edit" : "Add"} {config.singular}</h3>
        </div>
        <button
          className="icon-button form-close"
          type="button"
          onClick={onCancel}
          aria-label="Close form"
        >
          ×
        </button>
      </div>
      <div className="form-fields">
        {config.fields.map((field) => (
          <Field
            key={field.name}
            field={field}
            entity={entity}
            records={records}
            value={values[field.name]}
            onChange={(value) => updateField(field.name, value)}
          />
        ))}
      </div>
      <div className="form-actions">
        <button className="button button-secondary" type="button" onClick={onCancel}>
          Cancel
        </button>
        <button className="button button-primary" type="submit" disabled={saving}>
          {saving ? "Saving..." : record ? "Save changes" : `Create ${config.singular}`}
        </button>
      </div>
    </form>
  );
}

function Field({ field, entity, records, value, onChange }) {
  if (field.type === "many") {
    const options = records[field.source];
    return (
      <fieldset className="field field-wide multi-field">
        <legend>{field.label}</legend>
        {options.length ? (
          <div className="checkbox-grid">
            {options.map((option) => (
              <label className="checkbox-option" key={option.id}>
                <input
                  type="checkbox"
                  checked={value.includes(option.id)}
                  onChange={(event) => {
                    onChange(
                      event.target.checked
                        ? [...value, option.id]
                        : value.filter((id) => id !== option.id),
                    );
                  }}
                />
                <span>{optionLabel(field.source, option)}</span>
              </label>
            ))}
          </div>
        ) : (
          <p className="field-hint">
            No {entities[field.source].label.toLowerCase()} available yet.
          </p>
        )}
      </fieldset>
    );
  }

  const inputId = `field-${entity}-${field.name}`;
  const commonProps = {
    id: inputId,
    name: field.name,
    required: Boolean(field.required),
    value,
    onChange: (event) => onChange(event.target.value),
  };

  return (
    <div className={`field${field.type === "datetime-local" ? " field-wide" : ""}`}>
      <label htmlFor={inputId}>
        {field.label}
        {field.required && <span className="required-mark" aria-hidden="true"> *</span>}
      </label>
      {field.type === "select" ? (
        <select {...commonProps}>
          <option value="">Choose {field.source ? "a record" : "an option"}</option>
          {(field.source
            ? records[field.source].map((option) => ({
                value: option.id,
                label: optionLabel(field.source, option),
              }))
            : field.options.map((option) => ({ value: option, label: option }))
          ).map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
      ) : (
        <input
          {...commonProps}
          type={field.type}
          min={field.min}
          placeholder={field.type === "datetime-local" ? undefined : `Enter ${field.label.toLowerCase()}`}
        />
      )}
    </div>
  );
}

function statusClass(status) {
  if (status === "Connected") return "connected";
  if (status === "Connection failed") return "failed";
  return "connecting";
}

function statusTone(status) {
  const value = String(status || "").toLowerCase();
  if (value.includes("delay") || value.includes("cancel")) return "status-warning";
  if (value.includes("board") || value.includes("depart")) return "status-info";
  return "status-good";
}

function capitalize(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export default App;
