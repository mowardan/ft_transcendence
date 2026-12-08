# Monitoring Infrastructure

## 1. Overview

The monitoring infrastructure provides visibility into the health and performance of the application infrastructure.

It uses Prometheus to collect metrics, Node Exporter to monitor host resources, cAdvisor to monitor container resources, and Grafana to visualize metrics and manage alerts.

## 2. Architecture

The monitoring stack consists of four main components:

| Component | Responsibility |
|---|---|
| Prometheus | Collects and stores metrics |
| Node Exporter | Exposes host system metrics |
| cAdvisor | Exposes container resource metrics |
| Grafana | Visualizes metrics and manages alerts |

### Data Flow

1. Node Exporter exposes host metrics.
2. cAdvisor exposes container metrics.
3. Prometheus periodically scrapes both exporters.
4. Grafana queries Prometheus as its data source.
5. Grafana dashboards display system metrics.
6. Grafana Alerting evaluates alert rules and sends email notifications through SMTP.

## 3. Metrics Collection

### Node Exporter

Node Exporter provides host-level metrics, including:

- CPU usage
- Memory usage
- Disk usage
- Network traffic

### cAdvisor

cAdvisor provides container-level metrics, including:

- Container CPU usage
- Container memory consumption
- Container resource utilization

### Prometheus

Prometheus collects metrics from the configured targets.

The monitored targets include:

- `prometheus`
- `node-exporter`
- `cadvisor`

Target availability can be verified through the Prometheus Targets page:

`http://localhost:9090/targets`

## 4. Grafana Dashboards

Grafana uses Prometheus as its data source.

The monitoring dashboard includes:

| Panel | Description |
|---|---|
| Host CPU | Host processor utilization |
| Host RAM | Host memory consumption |
| Host Disk | Host disk utilization |
| Container CPU | Container processor usage |
| Container Memory | Container memory consumption |
| Network Traffic | Network activity |
| Service Availability | Availability of monitored targets |

## 5. Alerting

Grafana Alerting monitors Prometheus metrics and sends email notifications.

### ServiceDown Alert

The `ServiceDown` rule monitors Prometheus target availability.

PromQL query:

```promql
up == 0
```

When a monitored target becomes unavailable, the alert enters the Firing state.

Configuration:

- Rule name: `ServiceDown`
- Evaluation group: `service-monitoring`
- Evaluation interval: `1m`
- Pending period: `1m`
- Severity: `critical`
- Team: `devops`

### Email Notifications

Grafana uses Gmail SMTP to deliver alert notifications.

The configured contact point sends notifications when:

- An alert enters the Firing state.
- An alert returns to the Resolved state.

SMTP credentials are stored in the project root environment file, [.env](../.env), and are not committed to the repository. The Compose service reads them through the `GF_SMTP_PASSWORD` variable declared in [docker-compose.yml](../docker-compose.yml).

### Alert Testing

The alerting system was tested by stopping and restarting Node Exporter.

**Failure test:**

```bash
docker compose stop node-exporter
```

Expected result: Prometheus detects the unavailable target and Grafana sends a Firing notification.

**Recovery test:**

```bash
docker compose --env-file ./.env start node-exporter
```

Expected result: Prometheus resumes collecting metrics and Grafana sends a Resolved notification.

Both notification states were successfully tested.

## 6. Grafana Security

The following security measures were applied:

### Authentication

- The default Grafana credentials were replaced.
- A custom administrator password was configured.

### Network Access

Grafana is exposed on the default Docker bridge port mapping:

```yaml
ports:
  - "3000:3000"
```

This makes the UI reachable from the host machine at `http://localhost:3000`.

### SMTP Credentials

SMTP credentials are supplied through environment variables rather than being hardcoded in the Docker Compose configuration.

## 7. Verification

The monitoring stack was verified through the following checks:

- Prometheus successfully scrapes all configured targets.
- Node Exporter exposes host metrics.
- cAdvisor exposes container metrics.
- Grafana dashboards display collected metrics.
- ServiceDown enters Firing when a monitored target becomes unavailable.
- Recovery notifications are delivered when the target returns.
- Grafana authentication and access settings are configured.

## 8. Conclusion

The monitoring infrastructure provides centralized visibility into host and container performance, service availability, and alert notifications.

It enables early detection of infrastructure problems and provides a way to verify service recovery.