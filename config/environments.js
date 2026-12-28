const dotenv = require('dotenv');

// Load environment variables from .env
dotenv.config({ quiet: true });

const environments = {
    staging: {
        name: 'Staging',
        baseUrl:
            process.env.STAGING_BASE_URL ||
            'https://tourism-app-production-639963fd.up.railway.app'
    },

    production: {
        name: 'Production',
        baseUrl: process.env.PRODUCTION_BASE_URL
    },

    local: {
        name: 'Local',
        baseUrl:
            process.env.LOCAL_BASE_URL ||
            'http://localhost:3000'
    }
};

const environmentName = (
    process.env.TEST_ENV || 'staging'
).trim().toLowerCase();

if (!Object.prototype.hasOwnProperty.call(
    environments,
    environmentName
)) {
    throw new Error(
        `Invalid TEST_ENV: "${environmentName}". ` +
        `Supported environments: ${Object.keys(environments).join(', ')}`
    );
}

const selectedEnvironment = environments[environmentName];

if (!selectedEnvironment.baseUrl) {
    throw new Error(
        `The base URL for "${environmentName}" is missing. ` +
        `Configure it in your .env file.`
    );
}

let parsedUrl;

try {
    parsedUrl = new URL(selectedEnvironment.baseUrl);
} catch {
    throw new Error(
        `Invalid base URL for "${environmentName}": ` +
        selectedEnvironment.baseUrl
    );
}

if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
    throw new Error('The base URL must use HTTP or HTTPS.');
}

if (parsedUrl.username || parsedUrl.password) {
    throw new Error('Do not include credentials in the base URL.');
}

module.exports = {
    environmentName,
    environment: {
        ...selectedEnvironment,
        baseUrl: parsedUrl.origin
    },
    environments
};