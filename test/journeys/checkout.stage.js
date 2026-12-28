module.exports = async function checkoutStage() {
    // Return to the existing cart.
    // Do not create another booking.
    await browser.url('/cart');

    await browser.waitUntil(
        async () => (await $('body').getText()).includes('test-event'),
        {
            timeout: 20000,
            timeoutMsg:
                'Original booking is missing after account/trips navigation'
        }
    );

    const cartText = await $('body').getText();

    expect(cartText).toContain('22 Jan 2027');
    expect(cartText).toContain('1 adult');
    expect(cartText).not.toContain('2 adults');
    expect(cartText).not.toContain('1 child');

    console.log('Original cart booking verified');

    // Open checkout.
    const checkoutLink = $('a[href="/checkout"]');

    await checkoutLink.waitForClickable({
        timeout: 15000,
        timeoutMsg: 'Checkout link was not clickable'
    });

    await checkoutLink.click();

    await browser.waitUntil(
        async () => (await browser.getUrl()).includes('/checkout'),
        {
            timeout: 20000,
            timeoutMsg: 'Checkout did not open'
        }
    );

    await browser.waitUntil(
        async () => (await $('body').getText()).includes('Your details'),
        {
            timeout: 20000,
            timeoutMsg: 'Checkout form did not load'
        }
    );

    console.log('Checkout page opened');

    // Locate the visible Full name and Phone number inputs.
    // Search the entire page rather than restricting inputs to main.
    const fullNameInput = await browser.waitUntil(
        async () => {
            const inputs = await $$('input');

            for (const input of inputs) {
                if (!(await input.isDisplayed())) {
                    continue;
                }

                const type = (
                    await input.getProperty('type') || ''
                ).toLowerCase();

                if (type === 'text') {
                    return input;
                }
            }

            return false;
        },
        {
            timeout: 15000,
            timeoutMsg: 'Visible Full name input was not found'
        }
    );

    const phoneInput = await browser.waitUntil(
        async () => {
            const inputs = await $$('input');
            const visibleTextInputs = [];

            for (const input of inputs) {
                if (!(await input.isDisplayed())) {
                    continue;
                }

                const type = (
                    await input.getProperty('type') || ''
                ).toLowerCase();

                if (type === 'tel') {
                    return input;
                }

                if (type === 'text') {
                    visibleTextInputs.push(input);
                }
            }

            return visibleTextInputs[1] || false;
        },
        {
            timeout: 15000,
            timeoutMsg: 'Visible Phone number input was not found'
        }
    );

    await fullNameInput.waitForDisplayed({ timeout: 10000 });
    await fullNameInput.setValue('Test Customer');

    await phoneInput.waitForDisplayed({ timeout: 10000 });
    await phoneInput.setValue('08012345678');

    await browser.waitUntil(
        async () =>
            (await fullNameInput.getValue()) === 'Test Customer' &&
            (await phoneInput.getValue()) === '08012345678',
        {
            timeout: 10000,
            timeoutMsg: 'Full name and phone number were not entered'
        }
    );

    console.log('Full name entered: Test Customer');
    console.log('Phone number entered');

    // Accept the booking terms.
    const terms = await browser.waitUntil(
        async () => {
            const checkboxes = await $$('input[type="checkbox"]');

            for (const checkbox of checkboxes) {
                if (await checkbox.isDisplayed()) {
                    return checkbox;
                }
            }

            return false;
        },
        {
            timeout: 15000,
            timeoutMsg: 'Terms checkbox was not found'
        }
    );

    if (!(await terms.isSelected())) {
        await terms.click();
    }

    await browser.waitUntil(
        async () => await terms.isSelected(),
        {
            timeout: 10000,
            timeoutMsg: 'Terms checkbox was not selected'
        }
    );

    console.log('Booking terms accepted');

    // Locate the visible Pay button.
    const checkoutButton = await browser.waitUntil(
        async () => {
            const buttons = await $$('button[type="submit"]');

            for (const button of buttons) {
                if (await button.isDisplayed()) {
                    return button;
                }
            }

            return false;
        },
        {
            timeout: 15000,
            timeoutMsg: 'Checkout Pay button was not found'
        }
    );

    await checkoutButton.waitForEnabled({
        timeout: 15000,
        timeoutMsg:
            'Pay button did not enable after entering details and accepting terms'
    });

    await checkoutButton.waitForClickable({
        timeout: 15000,
        timeoutMsg: 'Checkout Pay button was not clickable'
    });

    console.log(
        'Clicking checkout button:',
        await checkoutButton.getText()
    );

    // Record existing windows before opening Paystack.
    const originalHandles = await browser.getWindowHandles();
    const originalHandle = await browser.getWindowHandle();

    await checkoutButton.click();

    let paymentHandle = null;

    await browser.waitUntil(
        async () => {
            const handles = await browser.getWindowHandles();

            const newHandle = handles.find(
                handle => !originalHandles.includes(handle)
            );

            if (newHandle) {
                await browser.switchToWindow(newHandle);
                paymentHandle = newHandle;
            }

            const url = await browser.getUrl();

            if (url.includes('checkout.paystack.com')) {
                paymentHandle = await browser.getWindowHandle();
                return true;
            }

            return false;
        },
        {
            timeout: 30000,
            interval: 1000,
            timeoutMsg:
                'Paystack checkout did not open after clicking Pay'
        }
    );

    console.log('Checkout completed');
    console.log('Paystack opened successfully');

    return {
        originalHandle,
        paymentHandle
    };
};