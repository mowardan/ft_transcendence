const http = require("node:http");
const net = require("node:net");
const { execFile } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

const PORT = 3000;
const CHECK_INTERVAL = 30_000;

const services = {
  backend: {
    name: "Backend",
    status: "checking",
    message: "Waiting for first check",
  },
  database: {
    name: "PostgreSQL",
    status: "checking",
    message: "Waiting for first check",
  },
  nginx: {
    name: "Nginx",
    status: "checking",
    message: "Waiting for first check",
  },
};

let lastCheckedAt = null;
let checking = false;

function checkHttp(url) {
  return fetch(url, {
    signal: AbortSignal.timeout(5000),
  })
    .then((response) => {
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      return { status: "online", message: "Responding normally" };
    })
    .catch((error) => ({
      status: "offline",
      message: error.message,
    }));
}

function checkDatabase() {
  return new Promise((resolve) => {
    execFile(
      "pg_isready",
      ["-h", "pg", "-p", "5432", "-t", "5"],
      (error) => {
        if (error) {
          resolve({
            status: "offline",
            message: "PostgreSQL is not accepting connections",
          });
          return;
        }

        resolve({
          status: "online",
          message: "Accepting connections",
        });
      }
    );
  });
}

function checkTcp(host, port) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host, port });
    let finished = false;

    function finish(result) {
      if (finished) return;
      finished = true;
      socket.destroy();
      resolve(result);
    }

    socket.setTimeout(5000);

    socket.on("connect", () => {
      finish({
        status: "online",
        message: "Port is reachable",
      });
    });

    socket.on("error", () => {
      finish({
        status: "offline",
        message: "Unable to reach the service",
      });
    });

    socket.on("timeout", () => {
      finish({
        status: "offline",
        message: "Connection timed out",
      });
    });
  });
}

async function runChecks() {
  if (checking) return;

  checking = true;

  try {
    const [backend, database, nginx] = await Promise.all([
      checkHttp("http://backend:8081/health/live"),
      checkDatabase(),
      checkHttp("https://nginx"),
    ]);

    services.backend = { name: "Backend", ...backend };
    services.database = { name: "PostgreSQL", ...database };
    services.nginx = { name: "Nginx", ...nginx };

    lastCheckedAt = new Date().toISOString();
  } finally {
    checking = false;
  }
}

function getOverallStatus() {
  const statuses = Object.values(services).map((service) => service.status);

  if (statuses.includes("checking")) return "checking";
  if (statuses.every((status) => status === "online")) return "operational";
  if (statuses.every((status) => status === "offline")) return "outage";

  return "degraded";
}

const server = http.createServer((req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");

  if (req.url === "/status") {
    res.writeHead(200, { "Content-Type": "application/json" });

    res.end(
      JSON.stringify({
        overall: getOverallStatus(),
        lastCheckedAt,
        interval: CHECK_INTERVAL,
        services,
      })
    );

    return;
  }

  if (req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ status: "ok" }));
    return;
  }

  if (req.url === "/" || req.url === "/index.html") {
    const filePath = path.join(__dirname, "index.html");

    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(fs.readFileSync(filePath));
    return;
  }

  res.writeHead(404);
  res.end("Not found");
});

server.listen(PORT, "0.0.0.0", async () => {
  console.log(`Status server listening on port ${PORT}`);

  await runChecks();

  setInterval(runChecks, CHECK_INTERVAL);
});