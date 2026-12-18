'use strict';

const { NodeSDK } = require('@opentelemetry/sdk-node');
const { getNodeAutoInstrumentations } = require('@opentelemetry/auto-instrumentations-node');

const sdk = new NodeSDK({
	instrumentations: [
		getNodeAutoInstrumentations({
			'@opentelemetry/instrumentation-http': {
				ignoreIncomingRequestHook: (request) =>
					typeof request.url === 'string' && request.url.startsWith('/health/'),
			},
			'@opentelemetry/instrumentation-pg': {
				// Keep SQL parameter values out of telemetry.
				enhancedDatabaseReporting: false,
			},
		}),
	],
});

sdk.start();

module.exports = sdk;
