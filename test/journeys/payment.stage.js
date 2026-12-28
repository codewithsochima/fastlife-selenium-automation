const fs = require('fs');
const path = require('path');

module.exports = async function paymentStage(paymentContext) {
    const reportDirectory = path.join(process.cwd(), 'reports', 'staging');
    fs.mkdirSync(reportDirectory, { recursive: true });

    await browser.switchToWindow(paymentContext.paymentHandle);

    await browser.waitUntil(async () => {
        const text = await $('body').getText();
        return text.includes('TEST') && text.includes('Success');
    }, {
        timeout: 20000,
        timeoutMsg: 'Paystack TEST mode was not confirmed. Payment was not submitted.'
    });

    console.log('Verified Paystack TEST mode');

    const successOption = $('//*[normalize-space(text())="Success"]');
    await successOption.waitForDisplayed({ timeout: 15000 });
    await successOption.waitForClickable({ timeout: 15000 });
    await successOption.click();

    await browser.saveScreenshot(
        path.join(reportDirectory, 'journey-paystack-success-selected.png')
    );

    const payButton = $('button[type="submit"]');
    await payButton.waitForDisplayed({ timeout: 15000 });
    await payButton.waitForEnabled({ timeout: 15000 });
    await payButton.waitForClickable({ timeout: 15000 });

    const payButtonText = await payButton.getText();
    if (!payButtonText.startsWith('Pay')) {
        throw new Error('Unexpected Paystack submit button: ' + payButtonText);
    }

    await payButton.click();

    await browser.waitUntil(async () => {
        const handles = await browser.getWindowHandles();

        for (const handle of handles) {
            let url;
            try {
                await browser.switchToWindow(handle);
                url = await browser.getUrl();
            } catch (error) {
                // A Paystack window may have closed during switching.
                if (/no such window|closed/i.test(String(error.message))) continue;
                throw error;
            }

            if (url.includes('checkout.paystack.com')) {
                const text = (await $('body').getText()).toLowerCase();

                if (text.includes('insufficient funds') ||
                    text.includes('transaction was declined')) {
                    throw new Error('PAYSTACK_DECLINED: ' + text);
                }

                const okayButton = $('button=Okay');
                if (await okayButton.isDisplayed()) {
                    await okayButton.click();
                }
            } else if (
                url.includes('tourism-app-production-639963fd.up.railway.app')
            ) {
                const heading = $('//*[normalize-space()="Payment received"]');
                if (await heading.isDisplayed()) return true;
            }
        }

        return false;
    }, {
        timeout: 60000,
        interval: 1000,
        timeoutMsg: 'Paystack did not return to Fastlife with Payment received'
    });

    const confirmationHeading = $('//*[normalize-space()="Payment received"]');
    await confirmationHeading.waitForDisplayed({ timeout: 30000 });

    const bookingButton = $('//*[normalize-space()="View your booking"]');
    await bookingButton.waitForDisplayed({ timeout: 15000 });

    const confirmationText = await $('main').getText();
    expect(confirmationText.toLowerCase()).toContain('payment received');

    fs.writeFileSync(
        path.join(reportDirectory, 'journey-payment-result.json'),
        JSON.stringify({
            paymentProvider: 'Paystack',
            paymentMode: 'TEST',
            paymentStatus: 'successful',
            confirmationUrl: await browser.getUrl(),
            confirmationText
        }, null, 2)
    );

    await browser.saveScreenshot(
        path.join(reportDirectory, 'journey-payment-success.png')
    );

    console.log('PAYSTACK SANDBOX PAYMENT SUCCESSFUL — Payment received');
    // Deliberately do not click View your booking.
};
