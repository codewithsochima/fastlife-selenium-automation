const fs = require('node:fs');
const path = require('node:path');

const {
    environmentName,
    environment
} = require('./config/environments');

// =====================================
// PROJECT PATHS
// =====================================

const projectRoot = __dirname;

const reportsDirectory = path.join(
    projectRoot,
    'reports',
    environmentName
);

const allureResultsDirectory = path.join(
    reportsDirectory,
    'allure-results'
);

const screenshotsDirectory = path.join(
    reportsDirectory,
    'screenshots'
);

// =====================================
// BROWSER CONFIGURATION
// =====================================

const headless = (
    process.env.HEADLESS || 'false'
).trim().toLowerCase() === 'true';

const chromeArguments = [
    '--window-size=1440,900'
];

if (headless) {
    chromeArguments.push('--headless=new');
}

// =====================================
// WEBDRIVERIO CONFIGURATION
// =====================================

exports.config = {

    // =====================================
    // RUNNER
    // =====================================

    runner: 'local',

    // =====================================
    // TEST SPECIFICATIONS
    // =====================================

    // Run all existing tests in the same
    // browser session and in this order.

    specs: [
        [
            './test/specs/homepage.e2e.js',
            './test/specs/experience.e2e.js',
            './test/specs/account.e2e.js',
            './test/specs/trips.e2e.js',
            './test/specs/checkout.e2e.js',
            './test/specs/payment.e2e.js'
        ]
    ],

    exclude: [],

    // Start with one browser for predictable
    // end-to-end customer journey testing.
    maxInstances: 1,

    // =====================================
    // BROWSER CAPABILITIES
    // =====================================

    capabilities: [
        {
            browserName: 'chrome',

            'goog:chromeOptions': {
                args: chromeArguments
            }
        }
    ],

    // =====================================
    // APPLICATION ENVIRONMENT
    // =====================================

    baseUrl: environment.baseUrl,

    // =====================================
    // LOGGING
    // =====================================

    logLevel: 'info',

    bail: 0,

    // =====================================
    // TIMEOUTS
    // =====================================

    waitforTimeout: 15000,

    waitforInterval: 500,

    connectionRetryTimeout: 120000,

    connectionRetryCount: 3,

    // =====================================
    // TEST FRAMEWORK
    // =====================================

    framework: 'mocha',

    mochaOpts: {
        ui: 'bdd',
        timeout: 90000
    },

    // =====================================
    // REPORTERS
    // =====================================

    reporters: [
        'spec',

        [
            'allure',
            {
                outputDir: allureResultsDirectory,
                disableWebdriverStepsReporting: false,
                disableWebdriverScreenshotsReporting: false
            }
        ]
    ],

    // =====================================
    // BEFORE TEST RUN
    // =====================================

    onPrepare: function () {

        fs.mkdirSync(
            allureResultsDirectory,
            { recursive: true }
        );

        fs.mkdirSync(
            screenshotsDirectory,
            { recursive: true }
        );

        console.log('');
        console.log(
            '====================================='
        );
        console.log(
            ' FASTLIFE SELENIUM AUTOMATION'
        );
        console.log(
            '====================================='
        );
        console.log(
            `Environment : ${environment.name}`
        );
        console.log(
            `Base URL    : ${environment.baseUrl}`
        );
        console.log(
            `Browser     : Chrome`
        );
        console.log(
            `Headless    : ${headless}`
        );
        console.log(
            '====================================='
        );
        console.log('');
    },

    // =====================================
    // BEFORE BROWSER TESTS
    // =====================================

    before: async function () {

        await browser.setWindowSize(
            1440,
            900
        );

        // Make the selected environment
        // available to future test files.
        global.testEnvironment = {
            key: environmentName,
            name: environment.name,
            baseUrl: environment.baseUrl
        };
    },

    // =====================================
    // AUTOMATIC FAILURE SCREENSHOTS
    // =====================================

    afterTest: async function (
        test,
        context,
        { error, passed }
    ) {

        if (passed) {
            return;
        }

        const safeTestName = (
            test.fullTitle ||
            test.title ||
            'failed-test'
        )
            .replace(/[^a-z0-9-_]+/gi, '-')
            .replace(/^-+|-+$/g, '')
            .slice(0, 120);

        const timestamp = new Date()
            .toISOString()
            .replace(/[:.]/g, '-');

        const screenshotPath = path.join(
            screenshotsDirectory,
            `${safeTestName}-${timestamp}.png`
        );

        try {

            // Capture a screenshot for Allure
            // through WebdriverIO's screenshot command.
            const screenshot =
                await browser.takeScreenshot();

            // Also save a physical copy locally.
            fs.writeFileSync(
                screenshotPath,
                screenshot,
                'base64'
            );

            console.log(
                `Failure screenshot saved: ${screenshotPath}`
            );

            if (error) {
                console.error(
                    `Test failure: ${error.message}`
                );
            }

        } catch (screenshotError) {

            console.error(
                'Unable to capture failure screenshot:',
                screenshotError.message
            );
        }
    },

    // =====================================
    // AFTER TEST RUN
    // =====================================

    onComplete: function (
        exitCode,
        config,
        capabilities,
        results
    ) {

        console.log('');
        console.log(
            '====================================='
        );
        console.log(
            ' FASTLIFE AUTOMATION COMPLETED'
        );
        console.log(
            '====================================='
        );
        console.log(
            `Environment: ${environment.name}`
        );
        console.log(
            `Exit code: ${exitCode}`
        );
        console.log(
            `Reports: ${reportsDirectory}`
        );
        console.log(
            '====================================='
        );
        console.log('');
    }
};