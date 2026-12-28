
const fs = require('fs');
const path = require('path');
const experiencePage = require('../pageobjects/experience.page');

describe('Fastlife Tourism - Guest Checkout Validation', () => {
    it('should validate guest details and booking terms without submitting payment', async () => {
        await experiencePage.open();
        await experiencePage.waitForPageLoad();

        await experiencePage.setDate('2027-01-22');
        await experiencePage.selectTime('19:00');
        await experiencePage.setGuestCounts(2, 1);

        await browser.waitUntil(
            async () => {
                const state = await experiencePage.getBookingState();
                return state.bookNowDisabled === false;
            },
            {
                timeout: 10000,
                timeoutMsg: 'Book now did not become enabled'
            }
        );

        await experiencePage.clickBookNow();

        await browser.waitUntil(
            async () => (await browser.getUrl()).includes('/cart'),
            {
                timeout: 15000,
                timeoutMsg: 'Cart page did not open'
            }
        );

        await browser.waitUntil(
            async () => (await $('body').getText()).includes('test-event'),
            {
                timeout: 20000,
                timeoutMsg: 'Booking did not appear in the cart'
            }
        );

        await $('a[href="/checkout"]').click();

        await browser.waitUntil(
            async () => (await browser.getUrl()).includes('/checkout'),
            {
                timeout: 15000,
                timeoutMsg: 'Checkout page did not open'
            }
        );

        await browser.waitUntil(
            async () => {
                return (await $('main').getText()).includes('Your details');
            },
            {
                timeout: 20000,
                timeoutMsg: 'Checkout form did not load'
            }
        );

        const initialState = await browser.execute(() => {
            const inputs = Array.from(document.querySelectorAll('input'));
            const textInputs = inputs.filter(input => input.type === 'text');
            const emailInput = inputs.find(input => input.type === 'email');
            const checkbox = inputs.find(input => input.type === 'checkbox');
            const payButton = Array.from(document.querySelectorAll('button'))
                .find(button => button.type === 'submit');

            return {
                textInputCount: textInputs.length,
                emailFound: Boolean(emailInput),
                checkboxFound: Boolean(checkbox),
                payButtonFound: Boolean(payButton),
                payButtonDisabled: payButton?.disabled
            };
        });

        expect(initialState.textInputCount).toBe(2);
        expect(initialState.emailFound).toBe(true);
        expect(initialState.checkboxFound).toBe(true);
        expect(initialState.payButtonFound).toBe(true);
        expect(initialState.payButtonDisabled).toBe(true);

        const invalidEmailState = await browser.execute(() => {
            const email = document.querySelector('input[type="email"]');
            const setter = Object.getOwnPropertyDescriptor(
                HTMLInputElement.prototype,
                'value'
            ).set;

            setter.call(email, 'invalid-email');
            email.dispatchEvent(new Event('input', { bubbles: true }));
            email.dispatchEvent(new Event('change', { bubbles: true }));

            return email.validity.valid;
        });

        expect(invalidEmailState).toBe(false);

        await browser.execute(() => {
            const inputs = Array.from(document.querySelectorAll('input'));
            const textInputs = inputs.filter(input => input.type === 'text');
            const email = inputs.find(input => input.type === 'email');

            const setter = Object.getOwnPropertyDescriptor(
                HTMLInputElement.prototype,
                'value'
            ).set;

            setter.call(textInputs[0], 'Test Customer');
            textInputs[0].dispatchEvent(new Event('input', { bubbles: true }));
            textInputs[0].dispatchEvent(new Event('change', { bubbles: true }));

            setter.call(textInputs[1], '08012345678');
            textInputs[1].dispatchEvent(new Event('input', { bubbles: true }));
            textInputs[1].dispatchEvent(new Event('change', { bubbles: true }));

            setter.call(email, 'test.customer@example.com');
            email.dispatchEvent(new Event('input', { bubbles: true }));
            email.dispatchEvent(new Event('change', { bubbles: true }));
        });

        const validEmailState = await browser.execute(() => {
            return document.querySelector('input[type="email"]').validity.valid;
        });

        expect(validEmailState).toBe(true);

        await browser.execute(() => {
            document.querySelector('input[type="checkbox"]').click();
        });

        await browser.waitUntil(
            async () => {
                return await browser.execute(() => {
                    const button = Array.from(document.querySelectorAll('button'))
                        .find(item => item.type === 'submit');

                    return button && !button.disabled;
                });
            },
            {
                timeout: 10000,
                timeoutMsg: 'Pay button did not enable after completing the form'
            }
        );

        await browser.execute(() => {
            document.querySelector('input[type="checkbox"]').click();
        });

        const result = await browser.execute(() => {
            const inputs = Array.from(document.querySelectorAll('input'));
            const button = Array.from(document.querySelectorAll('button'))
                .find(item => item.type === 'submit');

            return {
                url: window.location.href,
                fields: inputs.map(input => ({
                    type: input.type,
                    required: input.required,
                    value: input.type === 'checkbox'
                        ? input.checked
                        : input.value,
                    valid: input.type === 'checkbox'
                        ? null
                        : input.validity.valid
                })),
                payButtonDisabled: button.disabled,
                paymentSubmitted: false
            };
        });

        const reportDirectory = path.join(
            process.cwd(),
            'reports',
            'staging'
        );

        fs.mkdirSync(reportDirectory, { recursive: true });

        const reportPath = path.join(
            reportDirectory,
            'checkout-validation.json'
        );

        fs.writeFileSync(
            reportPath,
            JSON.stringify(result, null, 2)
        );

        console.log('Checkout validation saved:', reportPath);

        expect(result.payButtonDisabled).toBe(true);
        expect(result.paymentSubmitted).toBe(false);
    });
});
