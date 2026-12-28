const fs = require('fs');
const path = require('path');
const experiencePage = require('../pageobjects/experience.page');

describe('Fastlife Tourism - Paystack Sandbox Payment', () => {
    it('should complete a successful sandbox payment and verify confirmation', async () => {
        const reportDirectory = path.join(
            process.cwd(),
            'reports',
            'staging'
        );

        fs.mkdirSync(reportDirectory, { recursive: true });

        await experiencePage.open();
        await experiencePage.waitForPageLoad();

        await experiencePage.setDate('2027-01-22');
        await experiencePage.selectTime('19:00');
        await experiencePage.setGuestCounts(1, 0);

        await browser.waitUntil(
            async () => {
                const state =
                    await experiencePage.getBookingState();

                return state.bookNowDisabled === false;
            },
            {
                timeout: 10000,
                timeoutMsg: 'Book now did not become enabled'
            }
        );

        await experiencePage.clickBookNow();

        await browser.waitUntil(
            async () =>
                (await browser.getUrl()).includes('/cart'),
            {
                timeout: 15000,
                timeoutMsg: 'Cart did not open'
            }
        );

        await $('a[href="/checkout"]').click();

        await browser.waitUntil(
            async () =>
                (await browser.getUrl()).includes('/checkout'),
            {
                timeout: 15000,
                timeoutMsg: 'Checkout did not open'
            }
        );

        await browser.waitUntil(
            async () =>
                (await $('main').getText()).includes('Your details'),
            {
                timeout: 20000,
                timeoutMsg: 'Checkout form did not load'
            }
        );

        await browser.execute(() => {
            const inputs = Array.from(
                document.querySelectorAll('input')
            );

            const textInputs = inputs.filter(
                input => input.type === 'text'
            );

            const email = inputs.find(
                input => input.type === 'email'
            );

            const checkbox = inputs.find(
                input => input.type === 'checkbox'
            );

            const setter = Object.getOwnPropertyDescriptor(
                HTMLInputElement.prototype,
                'value'
            ).set;

            const fill = (element, value) => {
                setter.call(element, value);

                element.dispatchEvent(
                    new Event('input', { bubbles: true })
                );

                element.dispatchEvent(
                    new Event('change', { bubbles: true })
                );
            };

            fill(textInputs[0], 'Test Customer');
            fill(textInputs[1], '08012345678');
            fill(email, 'test.customer@example.com');

            if (!checkbox.checked) {
                checkbox.click();
            }
        });

        const checkoutButton = $(
            'main button[type="submit"]'
        );

        await checkoutButton.waitForEnabled({
            timeout: 10000,
            timeoutMsg: 'Checkout button did not become enabled'
        });

        const originalHandles =
            await browser.getWindowHandles();

        await checkoutButton.click();

        await browser.waitUntil(
            async () => {
                const currentHandles =
                    await browser.getWindowHandles();

                const url = await browser.getUrl();

                return (
                    currentHandles.length >
                        originalHandles.length ||
                    url.includes('checkout.paystack.com')
                );
            },
            {
                timeout: 30000,
                timeoutMsg: 'Paystack checkout did not open'
            }
        );

        const handles = await browser.getWindowHandles();

        if (handles.length > originalHandles.length) {
            const paymentHandle = handles.find(
                handle => !originalHandles.includes(handle)
            );

            await browser.switchToWindow(paymentHandle);
        }

        await browser.waitUntil(
            async () =>
                (await browser.getUrl()).includes(
                    'checkout.paystack.com'
                ),
            {
                timeout: 30000,
                timeoutMsg: 'Paystack checkout URL was not detected'
            }
        );

        await browser.waitUntil(
            async () => {
                const text = await $('body').getText();

                return (
                    text.includes('TEST') &&
                    text.includes('Success')
                );
            },
            {
                timeout: 20000,
                timeoutMsg: 'Paystack TEST mode was not confirmed'
            }
        );

        console.log('Verified Paystack TEST mode');

        const successOption = $(
            '//*[normalize-space(text())="Success"]'
        );

        await successOption.waitForDisplayed({
            timeout: 15000,
            timeoutMsg: 'Paystack Success option was not found'
        });

        await successOption.waitForClickable({
            timeout: 15000,
            timeoutMsg: 'Paystack Success option was not clickable'
        });

        await successOption.click();

        console.log('Clicked Paystack Success option');

        await browser.pause(1000);

        await browser.saveScreenshot(
            path.join(
                reportDirectory,
                'paystack-success-selected.png'
            )
        );

        const payButton = $('button[type="submit"]');

        await payButton.waitForDisplayed({
            timeout: 15000,
            timeoutMsg: 'Paystack Pay button did not appear'
        });

        await payButton.waitForEnabled({
            timeout: 15000,
            timeoutMsg: 'Paystack Pay button is disabled'
        });

        await payButton.waitForClickable({
            timeout: 15000,
            timeoutMsg: 'Paystack Pay button is not clickable'
        });

        const payButtonText = await payButton.getText();

        if (!payButtonText.startsWith('Pay')) {
            throw new Error(
                'Unexpected Paystack submit button: ' +
                payButtonText
            );
        }

        console.log('Clicking: ' + payButtonText);

        await payButton.click();

        console.log('Paystack Pay button clicked');

        // Check whether Paystack has returned to Fastlife.
        // Do not keep waiting on a window that has closed.
        await browser.waitUntil(
            async () => {
                const currentHandles =
                    await browser.getWindowHandles();

                for (const handle of currentHandles) {
                    try {
                        await browser.switchToWindow(handle);

                        const url = await browser.getUrl();

                        if (
                            url.includes(
                                'tourism-app-production-639963fd.up.railway.app'
                            )
                        ) {
                            return true;
                        }

                        if (
                            url.includes('checkout.paystack.com')
                        ) {
                            const text = (
                                await $('body').getText()
                            ).toLowerCase();

                            if (
                                text.includes('insufficient funds') ||
                                text.includes(
                                    'transaction was declined'
                                )
                            ) {
                                throw new Error(
                                    'PAYSTACK_DECLINED: ' + text
                                );
                            }

                            const okayButton = $(
                                'button=Okay'
                            );

                            if (
                                await okayButton.isDisplayed()
                            ) {
                                await okayButton.click();

                                console.log(
                                    'Clicked Paystack Okay button'
                                );
                            }
                        }
                    } catch (error) {
                        if (
                            error.message.includes(
                                'PAYSTACK_DECLINED'
                            )
                        ) {
                            throw error;
                        }

                        // A payment window may close
                        // while switching between windows.
                    }
                }

                return false;
            },
            {
                timeout: 60000,
                interval: 1000,
                timeoutMsg: 'Paystack did not return to Fastlife'
            }
        );

        console.log('Returned to Fastlife');

        // EXACT confirmation text from the screenshot.
        const confirmationHeading = $(
            '//*[normalize-space()="Payment received"]'
        );

        await confirmationHeading.waitForDisplayed({
            timeout: 30000,
            timeoutMsg: 'Payment received was not displayed'
        });

        console.log('Verified: Payment received');

        const bookingButton = $(
            '//*[normalize-space()="View your booking"]'
        );

        await bookingButton.waitForDisplayed({
            timeout: 15000,
            timeoutMsg: 'View your booking was not displayed'
        });

        const confirmationText =
            await $('main').getText();

        const result = {
            paymentProvider: 'Paystack',
            paymentMode: 'TEST',
            paymentStatus: 'successful',
            confirmationUrl: await browser.getUrl(),
            confirmationText
        };

        fs.writeFileSync(
            path.join(
                reportDirectory,
                'payment-result.json'
            ),
            JSON.stringify(result, null, 2)
        );

        await browser.saveScreenshot(
            path.join(
                reportDirectory,
                'payment-success.png'
            )
        );

        expect(
            confirmationText.toLowerCase()
        ).toContain('payment received');

        console.log(
            'PAYSTACK SANDBOX PAYMENT SUCCESSFUL'
        );
    });
});