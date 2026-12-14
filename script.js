
const API_BASE =
    window.location.protocol === "file:" ||
        window.location.port === "5500" ||
        window.location.port === "5501"
        ? "http://localhost:3000"
        : window.location.origin;

// Match the UI options with backend algorithm names
const algorithmMap = {
    "fixed-window": "fixed",
    "sliding-window": "sliding",
    "token-bucket": "token"
};

const algorithmNames = {
    fixed: "Fixed Window",
    sliding: "Sliding Window",
    token: "Token Bucket"
};

const algorithmSelect = document.getElementById("algorithm");
const clientInput = document.getElementById("clientId");
const logs = document.getElementById("requestLogs");

let requestNumber = 0;
let isBusy = false;

// Get selected algorithm
function getAlgorithm() {
    return algorithmMap[algorithmSelect.value];
}

// Get client name
function getClientId() {
    return clientInput.value.trim();
}

// Display request in table
function addLog(client, algorithm, status) {
    requestNumber++;

    const empty = logs.querySelector(".empty-message");
    if (empty) logs.innerHTML = "";

    const row = document.createElement("tr");

    const time = new Date().toLocaleTimeString();

    const statusClass =
        status === "ALLOWED" ? "status-allowed" : "status-blocked";

    row.innerHTML = `
        <td>${time}</td>
        <td>${escapeHTML(client)}</td>
        <td>${algorithmNames[algorithm]}</td>
        <td>#${requestNumber}</td>
        <td><span class="${statusClass}">${status}</span></td>
    `;

    logs.prepend(row);

    // Keep the latest 100 logs
    while (logs.children.length > 100) {
        logs.removeChild(logs.lastElementChild);
    }
}

// Prevent HTML injection in client names
function escapeHTML(value) {
    return value.replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

// Send one request to backend
async function sendRequest(client, algorithm) {
    const response = await fetch(`${API_BASE}/api/request`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            clientId: client,
            algorithm: algorithm
        })
    });

    const data = await response.json();

    if (!response.ok && response.status !== 429) {
        throw new Error(data.error || "Request failed");
    }

    addLog(client, algorithm, data.status);

    return data;
}

// Update statistics displayed on dashboard
async function updateStats() {
    const client = getClientId();
    const algorithm = getAlgorithm();

    if (!client) return;

    const url = new URL(`${API_BASE}/api/stats`);
    url.searchParams.set("clientId", client);
    url.searchParams.set("algorithm", algorithm);

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Could not fetch statistics");
    }

    const data = await response.json();

    const stats = data.statistics || [];

    let total = 0;
    let allowed = 0;
    let blocked = 0;

    stats.forEach(item => {
        total += item.totalRequests;
        allowed += item.allowedRequests;
        blocked += item.blockedRequests;
    });

    document.getElementById("totalRequests").textContent = total;
    document.getElementById("allowedRequests").textContent = allowed;
    document.getElementById("blockedRequests").textContent = blocked;

    const rate = total === 0
        ? 0
        : ((allowed / total) * 100).toFixed(1);

    document.getElementById("successRate").textContent = rate + "%";
}

// Check whether backend is running
async function checkServer() {
    const status = document.getElementById("serverStatus");
    const dot = document.querySelector(".status-dot");

    try {
        const response = await fetch(`${API_BASE}/health`);

        if (!response.ok) throw new Error("Server unavailable");

        status.textContent = "Server Connected";
        dot.style.background = "#16a34a";

    } catch (error) {
        status.textContent = "Server Offline";
        dot.style.background = "#dc2626";
    }
}

// Disable buttons while an operation is running
function setBusy(value) {
    isBusy = value;

    document.getElementById("singleRequestBtn").disabled = value;
    document.getElementById("burstRequestBtn").disabled = value;
    document.getElementById("resetBtn").disabled = value;
    document.getElementById("benchmarkBtn").disabled = value;
}

// Single request button
document.getElementById("singleRequestBtn")
    .addEventListener("click", async () => {

        if (isBusy) return;

        const client = getClientId();
        const algorithm = getAlgorithm();

        if (!client) {
            alert("Please enter a client name");
            return;
        }

        setBusy(true);

        try {
            await sendRequest(client, algorithm);
            await updateStats();

        } catch (error) {
            alert("Error: " + error.message);
        } finally {
            setBusy(false);
        }
    });

// Send 50 requests
document.getElementById("burstRequestBtn")
    .addEventListener("click", async () => {

        if (isBusy) return;

        const client = getClientId();
        const algorithm = getAlgorithm();

        if (!client) {
            alert("Please enter a client name");
            return;
        }

        setBusy(true);

        try {
            let allowed = 0;
            let blocked = 0;

            for (let i = 0; i < 50; i++) {
                const result = await sendRequest(client, algorithm);

                if (result.allowed) {
                    allowed++;
                } else {
                    blocked++;
                }
            }

            await updateStats();

            alert(
                `50 Requests Completed!\n\n` +
                `Allowed: ${allowed}\n` +
                `Blocked: ${blocked}`
            );

        } catch (error) {
            alert("Burst failed: " + error.message);
        } finally {
            setBusy(false);
        }
    });

// Reset selected client and algorithm
document.getElementById("resetBtn")
    .addEventListener("click", async () => {

        if (isBusy) return;

        const client = getClientId();
        const algorithm = getAlgorithm();

        if (!client) {
            alert("Please enter a client name");
            return;
        }

        if (!confirm("Reset this client's selected algorithm?")) {
            return;
        }

        setBusy(true);

        try {
            const response = await fetch(`${API_BASE}/api/reset`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    clientId: client,
                    algorithm: algorithm
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Reset failed");
            }

            requestNumber = 0;
            logs.innerHTML = `
                <tr>
                    <td colspan="5" class="empty-message">
                        Statistics reset. Send a new request!
                    </td>
                </tr>
            `;

            await updateStats();
            alert("Successfully reset!");

        } catch (error) {
            alert("Reset error: " + error.message);
        } finally {
            setBusy(false);
        }
    });

// Clear only visible logs
document.getElementById("clearLogsBtn")
    .addEventListener("click", () => {
        logs.innerHTML = `
            <tr>
                <td colspan="5" class="empty-message">
                    Logs cleared.
                </td>
            </tr>
        `;
    });

// Run 50 requests for each algorithm and compare results
document.getElementById("benchmarkBtn")
    .addEventListener("click", async () => {

        if (isBusy) return;

        const client = getClientId();

        if (!client) {
            alert("Please enter a client name");
            return;
        }

        setBusy(true);

        const results = [];

        try {
            for (const algorithm of ["fixed", "sliding", "token"]) {

                // Start each algorithm with fresh state
                const resetResponse = await fetch(`${API_BASE}/api/reset`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        clientId: client,
                        algorithm: algorithm
                    })
                });

                if (!resetResponse.ok) {
                    throw new Error("Could not reset " + algorithm);
                }

                let allowed = 0;
                let blocked = 0;

                for (let i = 0; i < 50; i++) {
                    const result = await sendRequest(client, algorithm);

                    if (result.allowed) {
                        allowed++;
                    } else {
                        blocked++;
                    }
                }

                results.push({
                    algorithm: algorithmNames[algorithm],
                    allowed,
                    blocked
                });
            }

            // Show benchmark comparison
            const output = document.getElementById("benchmarkResults");

            output.innerHTML = `
                <h3>50-Request Burst Comparison</h3>
                <table>
                    <thead>
                        <tr>
                            <th>Algorithm</th>
                            <th>Allowed</th>
                            <th>Blocked</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${results.map(item => `
                            <tr>
                                <td>${item.algorithm}</td>
                                <td>${item.allowed}</td>
                                <td>${item.blocked}</td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
                <p style="margin-top:15px">
                    Each algorithm was reset before its 50-request test.
                </p>
            `;

            await updateStats();

        } catch (error) {
            alert("Benchmark error: " + error.message);
        } finally {
            setBusy(false);
        }
    });

// Refresh stats when algorithm or client changes
algorithmSelect.addEventListener("change", async () => {
    try {
        await updateStats();
    } catch (error) {
        console.error(error);
    }
});

clientInput.addEventListener("change", async () => {
    try {
        await updateStats();
    } catch (error) {
        console.error(error);
    }
});

// Initial dashboard setup
checkServer();
updateStats().catch(() => {});
setInterval(checkServer, 5000);
