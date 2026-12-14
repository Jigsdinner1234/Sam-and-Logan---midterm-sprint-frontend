const entityConfig = {
    cities: {
        label: "Cities",
        singular: "city",
        path: "/api/cities",
        columns: [
            { label: "Name", value: (row) => row.name },
            { label: "State", value: (row) => row.state },
            { label: "Population", value: (row) => Number(row.population).toLocaleString() },
            { label: "Airports", value: (row) => relatedNames("airports", row.airportIds, (item) => `${item.name} (${item.code})`) },
            { label: "Passengers", value: (row) => relatedNames("passengers", row.passengerIds, (item) => `${item.firstName} ${item.lastName}`) }
        ],
        fields: [
            { name: "name", label: "City name", type: "text", required: true },
            { name: "state", label: "State / province", type: "text", required: true },
            { name: "population", label: "Population", type: "number", min: 0, required: true }
        ]
    },
    airports: {
        label: "Airports",
        singular: "airport",
        path: "/api/airports",
        columns: [
            { label: "Name", value: (row) => row.name },
            { label: "Code", value: (row) => row.code },
            { label: "City", value: (row) => findById("cities", row.cityId, (item) => `${item.name}, ${item.state}`) },
            { label: "Aircraft", value: (row) => relatedNames("aircraft", row.aircraftIds, (item) => item.type) }
        ],
        fields: [
            { name: "name", label: "Airport name", type: "text", required: true },
            { name: "code", label: "Airport code", type: "text", required: true },
            { name: "cityId", label: "City", type: "select", source: "cities", required: true },
            { name: "aircraftIds", label: "Aircraft", type: "many", source: "aircraft" }
        ]
    },
    passengers: {
        label: "Passengers",
        singular: "passenger",
        path: "/api/passengers",
        columns: [
            { label: "Name", value: (row) => `${row.firstName} ${row.lastName}` },
            { label: "Phone", value: (row) => row.phoneNumber },
            { label: "City", value: (row) => findById("cities", row.cityId, (item) => `${item.name}, ${item.state}`) },
            { label: "Aircraft", value: (row) => relatedNames("aircraft", row.aircraftIds, (item) => item.type) }
        ],
        fields: [
            { name: "firstName", label: "First name", type: "text", required: true },
            { name: "lastName", label: "Last name", type: "text", required: true },
            { name: "phoneNumber", label: "Phone number", type: "tel", required: true },
            { name: "cityId", label: "City", type: "select", source: "cities", required: true },
            { name: "aircraftIds", label: "Aircraft", type: "many", source: "aircraft" }
        ]
    },
    aircraft: {
        label: "Aircraft",
        singular: "aircraft",
        path: "/api/aircraft",
        columns: [
            { label: "Type", value: (row) => row.type },
            { label: "Airline", value: (row) => row.airlineName },
            { label: "Passenger capacity", value: (row) => row.numberOfPassengers },
            { label: "Passengers", value: (row) => relatedNames("passengers", row.passengerIds, (item) => `${item.firstName} ${item.lastName}`) },
            { label: "Airports", value: (row) => relatedNames("airports", row.airportIds, (item) => `${item.name} (${item.code})`) }
        ],
        fields: [
            { name: "type", label: "Aircraft type", type: "text", required: true },
            { name: "airlineName", label: "Airline", type: "text", required: true },
            { name: "numberOfPassengers", label: "Passenger capacity", type: "number", min: 0, required: true },
            { name: "passengerIds", label: "Passengers", type: "many", source: "passengers" },
            { name: "airportIds", label: "Airports", type: "many", source: "airports" }
        ]
    },
    airlines: {
        label: "Airlines",
        singular: "airline",
        path: "/api/airlines",
        columns: [
            { label: "Name", value: (row) => row.name },
            { label: "Code", value: (row) => row.code }
        ],
        fields: [
            { name: "name", label: "Airline name", type: "text", required: true },
            { name: "code", label: "Airline code", type: "text", required: true }
        ]
    },
    gates: {
        label: "Gates",
        singular: "gate",
        path: "/api/gates",
        columns: [
            { label: "Gate", value: (row) => row.gateNumber },
            { label: "Terminal", value: (row) => row.terminal },
            { label: "Airport", value: (row) => findById("airports", row.airportId, (item) => `${item.name} (${item.code})`) }
        ],
        fields: [
            { name: "gateNumber", label: "Gate number", type: "text", required: true },
            { name: "terminal", label: "Terminal", type: "text", required: true },
            { name: "airportId", label: "Airport", type: "select", source: "airports", required: true }
        ]
    },
    flights: {
        label: "Flights",
        singular: "flight",
        path: "/api/flights",
        columns: [
            { label: "Flight", value: (row) => row.flightNumber },
            { label: "Direction", value: (row) => row.direction },
            { label: "Scheduled", value: (row) => formatFlightTime(row.scheduledTime) },
            { label: "Airline", value: (row) => `${row.airlineName} (${row.airlineCode})` },
            { label: "Airport", value: (row) => findById("airports", row.airportId, (item) => item.code) },
            { label: "Gate", value: (row) => `${row.gateNumber} · ${row.terminal}` },
            { label: "Status", value: (row) => row.status }
        ],
        fields: [
            { name: "flightNumber", label: "Flight number", type: "text", required: true },
            { name: "direction", label: "Direction", type: "select", options: ["ARRIVAL", "DEPARTURE"], required: true },
            { name: "scheduledTime", label: "Scheduled time", type: "datetime-local", required: true },
            { name: "status", label: "Status", type: "text", required: true },
            { name: "airportId", label: "Airport", type: "select", source: "airports", required: true },
            { name: "airlineId", label: "Airline", type: "select", source: "airlines", required: true },
            { name: "gateId", label: "Gate", type: "select", source: "gates", required: true }
        ]
    }
};

const records = { cities: [], airports: [], passengers: [], aircraft: [], airlines: [], gates: [], flights: [] };
let activeEntity = "cities";
let editingId = null;
let selectedAirportId = null;

const apiUrlInput = document.querySelector("#api-url");
const connectionStatus = document.querySelector("#connection-status");
const tabs = document.querySelector("#entity-tabs");
const title = document.querySelector("#section-title");
const tableHead = document.querySelector("#table-head");
const tableBody = document.querySelector("#table-body");
const message = document.querySelector("#message");
const formContainer = document.querySelector("#form-container");
const recordForm = document.querySelector("#record-form");
const formTitle = document.querySelector("#form-title");
const formFields = document.querySelector("#form-fields");
const newRecordButton = document.querySelector("#new-record");
const boardAirport = document.querySelector("#board-airport");
const boardStatus = document.querySelector("#board-status");
const arrivalsBody = document.querySelector("#arrivals-body");
const departuresBody = document.querySelector("#departures-body");

function apiBase() {
    return apiUrlInput.value.trim().replace(/\/+$/, "");
}

async function request(path, options = {}) {
    const headers = { ...(options.headers || {}) };
    if (options.body) {
        headers["Content-Type"] = "application/json";
    }
    const response = await fetch(`${apiBase()}${path}`, { ...options, headers });
    if (response.status === 204) {
        return null;
    }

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
        throw new Error((data && (data.detail || data.message)) || `Request failed (${response.status})`);
    }
    return data;
}

async function fetchCities() {
    const firstPage = await request("/api/cities?page=0&size=100");
    const cities = firstPage.content || [];
    const remainingPages = [];
    for (let page = 1; page < firstPage.totalPages; page += 1) {
        remainingPages.push(request(`/api/cities?page=${page}&size=100`));
    }
    const pages = await Promise.all(remainingPages);
    pages.forEach((page) => cities.push(...page.content));
    return cities;
}

async function loadRecords() {
    const [cities, airports, passengers, aircraft, airlines, gates, flights] = await Promise.all([
        fetchCities(),
        request("/api/airports"),
        request("/api/passengers"),
        request("/api/aircraft"),
        request("/api/airlines"),
        request("/api/gates"),
        request("/api/flights")
    ]);
    records.cities = cities;
    records.airports = airports;
    records.passengers = passengers;
    records.aircraft = aircraft;
    records.airlines = airlines;
    records.gates = gates;
    records.flights = flights;
}

function relatedNames(entity, ids, labelFor) {
    const names = (ids || [])
        .map((id) => records[entity].find((item) => item.id === id))
        .filter(Boolean)
        .map(labelFor);
    return names.length ? names.join(", ") : "—";
}

function findById(entity, id, labelFor) {
    const record = records[entity].find((item) => item.id === id);
    return record ? labelFor(record) : "—";
}

function element(tagName, className, text) {
    const node = document.createElement(tagName);
    if (className) {
        node.className = className;
    }
    if (text !== undefined) {
        node.textContent = text;
    }
    return node;
}

function renderTabs() {
    tabs.replaceChildren();
    Object.entries(entityConfig).forEach(([key, config]) => {
        const tab = element("button", "tab", config.label);
        tab.type = "button";
        tab.setAttribute("aria-selected", String(key === activeEntity));
        tab.addEventListener("click", () => {
            activeEntity = key;
            closeForm();
            clearMessage();
            render();
        });
        tabs.append(tab);
    });
}

function renderTable() {
    const config = entityConfig[activeEntity];
    title.textContent = config.label;
    newRecordButton.textContent = `＋ Add ${config.singular}`;

    const headerRow = element("tr");
    config.columns.forEach((column) => headerRow.append(element("th", "", column.label)));
    headerRow.append(element("th", "", "Actions"));
    tableHead.replaceChildren(headerRow);
    tableBody.replaceChildren();

    if (!records[activeEntity].length) {
        const row = element("tr");
        const cell = element("td", "empty-state", `No ${config.label.toLowerCase()} yet. Add one to get started.`);
        cell.colSpan = config.columns.length + 1;
        row.append(cell);
        tableBody.append(row);
        return;
    }

    records[activeEntity].forEach((record) => {
        const row = element("tr");
        config.columns.forEach((column) => row.append(element("td", "", String(column.value(record) ?? "—"))));
        const actions = element("div", "row-actions");
        const editButton = element("button", "button button-quiet", "Edit");
        editButton.type = "button";
        editButton.dataset.action = "edit";
        editButton.dataset.id = record.id;
        const deleteButton = element("button", "button button-quiet", "Delete");
        deleteButton.type = "button";
        deleteButton.dataset.action = "delete";
        deleteButton.dataset.id = record.id;
        actions.append(editButton, deleteButton);
        const actionCell = element("td");
        actionCell.append(actions);
        row.append(actionCell);
        tableBody.append(row);
    });
}

function renderAirportPicker() {
    boardAirport.replaceChildren();
    if (!records.airports.length) {
        const option = element("option", "", "No airports available");
        option.value = "";
        boardAirport.append(option);
        boardAirport.disabled = true;
        selectedAirportId = null;
        return;
    }

    if (!records.airports.some((airport) => airport.id === selectedAirportId)) {
        selectedAirportId = records.airports[0].id;
    }
    records.airports.forEach((airport) => {
        const option = element("option", "", `${airport.name} (${airport.code})`);
        option.value = airport.id;
        boardAirport.append(option);
    });
    boardAirport.value = String(selectedAirportId);
    boardAirport.disabled = false;
}

function render() {
    renderTabs();
    renderTable();
    renderAirportPicker();
}

function formatFlightTime(value) {
    return value ? new Date(value).toLocaleString() : "—";
}

async function loadAirportBoard() {
    const airportId = selectedAirportId;
    const requestId = ++boardRequestId;
    arrivalsBody.replaceChildren();
    departuresBody.replaceChildren();
    if (airportId === null) {
        boardStatus.textContent = "Add an airport and connect to view its schedule.";
        return;
    }

    boardStatus.textContent = "Loading flight schedule…";
    try {
        const flights = await request(`/api/airports/${airportId}/flights`);
        if (requestId !== boardRequestId) {
            return;
        }
        renderFlightList(arrivalsBody, flights.filter((flight) => flight.direction === "ARRIVAL"));
        renderFlightList(departuresBody, flights.filter((flight) => flight.direction === "DEPARTURE"));
        const airport = records.airports.find((item) => item.id === airportId);
        boardStatus.textContent = `${airport ? `${airport.name} (${airport.code})` : "Selected airport"} · ${flights.length} scheduled flight${flights.length === 1 ? "" : "s"}`;
    } catch (error) {
        if (requestId === boardRequestId) {
            boardStatus.textContent = `Could not load this airport's flights: ${error.message}`;
        }
    }
}

function renderFlightList(target, flights) {
    target.replaceChildren();
    if (!flights.length) {
        const row = element("tr");
        row.append(element("td", "empty-state", "No scheduled flights."));
        row.firstElementChild.colSpan = 5;
        target.append(row);
        return;
    }

    flights.forEach((flight) => {
        const row = element("tr");
        row.append(
            element("td", "", formatFlightTime(flight.scheduledTime)),
            element("td", "", flight.flightNumber),
            element("td", "", `${flight.airlineName} (${flight.airlineCode})`),
            element("td", "", `${flight.gateNumber} · ${flight.terminal}`),
            element("td", "", flight.status)
        );
        target.append(row);
    });
}

function fieldWrapper(label, wide = false) {
    return element("div", wide ? "field field-wide" : "field");
}

function addField(field, currentValue) {
    const wrapper = fieldWrapper(field.label, field.type === "many");
    if (field.type === "many") {
        const fieldset = element("fieldset");
        fieldset.dataset.field = field.name;
        fieldset.append(element("legend", "", field.label));
        const options = records[field.source];
        if (!options.length) {
            fieldset.append(element("p", "", `No ${entityConfig[field.source].label.toLowerCase()} available yet.`));
        } else {
            const list = element("div", "checkbox-list");
            options.forEach((option) => {
                const label = element("label", "checkbox-option");
                const checkbox = document.createElement("input");
                checkbox.type = "checkbox";
                checkbox.name = field.name;
                checkbox.value = option.id;
                checkbox.checked = (currentValue || []).includes(option.id);
                label.append(checkbox, element("span", "", optionLabel(field.source, option)));
                list.append(label);
            });
            fieldset.append(list);
        }
        wrapper.append(fieldset);
        formFields.append(wrapper);
        return;
    }

    const label = element("label", "", field.label);
    label.htmlFor = `field-${field.name}`;
    let input;
    if (field.type === "select") {
        input = document.createElement("select");
        const placeholder = element("option", "", "Choose a record");
        placeholder.value = "";
        placeholder.disabled = true;
        input.append(placeholder);
        const choices = field.source
            ? records[field.source].map((option) => ({ value: option.id, label: optionLabel(field.source, option) }))
            : field.options.map((option) => ({ value: option, label: option }));
        choices.forEach((option) => {
            const choice = element("option", "", option.label);
            choice.value = option.value;
            input.append(choice);
        });
    } else {
        input = document.createElement("input");
        input.type = field.type;
        if (field.min !== undefined) {
            input.min = String(field.min);
        }
    }
    input.id = `field-${field.name}`;
    input.name = field.name;
    input.required = Boolean(field.required);
    if (currentValue !== undefined && currentValue !== null) {
        input.value = String(currentValue);
    } else if (field.type === "select") {
        input.value = "";
    }
    wrapper.append(label, input);
    formFields.append(wrapper);
}

function optionLabel(entity, record) {
    if (entity === "cities") {
        return `${record.name}, ${record.state}`;
    }
    if (entity === "airports") {
        return `${record.name} (${record.code})`;
    }
    if (entity === "passengers") {
        return `${record.firstName} ${record.lastName}`;
    }
    if (entity === "airlines") {
        return `${record.name} (${record.code})`;
    }
    if (entity === "gates") {
        return `${record.gateNumber} · ${record.terminal}`;
    }
    return `${record.type} — ${record.airlineName}`;
}

function openForm(record = null) {
    editingId = record ? record.id : null;
    const config = entityConfig[activeEntity];
    formTitle.textContent = `${editingId === null ? "Add" : "Edit"} ${config.singular}`;
    formFields.replaceChildren();
    config.fields.forEach((field) => {
        const currentValue = record ? record[field.name] : undefined;
        addField(field, field.type === "datetime-local" && currentValue ? currentValue.slice(0, 16) : currentValue);
    });
    formContainer.hidden = false;
    clearMessage();
    formContainer.scrollIntoView({ behavior: "smooth", block: "start" });
}

function closeForm() {
    editingId = null;
    formContainer.hidden = true;
    recordForm.reset();
    formFields.replaceChildren();
}

function clearMessage() {
    message.hidden = true;
    message.textContent = "";
    message.className = "message";
}

function showMessage(text, kind) {
    message.textContent = text;
    message.className = `message message-${kind}`;
    message.hidden = false;
}

function formPayload(formData) {
    const config = entityConfig[activeEntity];
    const payload = {};
    config.fields.forEach((field) => {
        if (field.type === "many") {
            payload[field.name] = Array.from(
                recordForm.querySelectorAll(`input[name="${field.name}"]:checked`),
                (input) => Number(input.value)
            );
        } else if (field.type === "number") {
            payload[field.name] = Number(formData.get(field.name));
        } else if (field.type === "select") {
            const value = formData.get(field.name);
            payload[field.name] = field.source ? Number(value) : String(value);
        } else {
            payload[field.name] = String(formData.get(field.name)).trim();
        }
    });
    return payload;
}

async function refresh(successText) {
    connectionStatus.textContent = "Loading…";
    try {
        await loadRecords();
        render();
        await loadAirportBoard();
        connectionStatus.textContent = "Connected";
        if (successText) {
            showMessage(successText, "success");
        }
    } catch (error) {
        connectionStatus.textContent = "Connection failed";
        showMessage(`Could not load directory data: ${error.message}`, "error");
    }
}

let boardRequestId = 0;

newRecordButton.addEventListener("click", () => openForm());
document.querySelector("#cancel-form").addEventListener("click", closeForm);
boardAirport.addEventListener("change", () => {
    selectedAirportId = Number(boardAirport.value);
    loadAirportBoard();
});

document.querySelector("#connection-form").addEventListener("submit", (event) => {
    event.preventDefault();
    closeForm();
    refresh();
});

recordForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const config = entityConfig[activeEntity];
    const method = editingId === null ? "POST" : "PUT";
    const endpoint = editingId === null ? config.path : `${config.path}/${editingId}`;
    try {
        await request(endpoint, {
            method,
            body: JSON.stringify(formPayload(new FormData(recordForm)))
        });
        closeForm();
        await refresh(`${config.singular[0].toUpperCase()}${config.singular.slice(1)} saved.`);
    } catch (error) {
        showMessage(`Could not save ${config.singular}: ${error.message}`, "error");
    }
});

tableBody.addEventListener("click", async (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) {
        return;
    }
    const config = entityConfig[activeEntity];
    const record = records[activeEntity].find((item) => item.id === Number(button.dataset.id));
    if (button.dataset.action === "edit" && record) {
        openForm(record);
        return;
    }
    if (button.dataset.action === "delete" && record) {
        const label = optionLabel(activeEntity, record);
        if (!window.confirm(`Delete ${label}?`)) {
            return;
        }
        try {
            await request(`${config.path}/${record.id}`, { method: "DELETE" });
            await refresh(`${config.singular[0].toUpperCase()}${config.singular.slice(1)} deleted.`);
        } catch (error) {
            showMessage(`Could not delete ${config.singular}: ${error.message}`, "error");
        }
    }
});

render();
renderAirportPicker();
refresh();
