
const fs = require('fs');
const path = require('path');
const experiencePage = require('../pageobjects/experience.page');

describe('Fastlife Tourism - Experience Booking Form', () => {
    beforeEach(async () => {
        await experiencePage.open();
        await experiencePage.waitForPageLoad();
    });

    it('should display the default booking details', async () => {
        const state = await experiencePage.getBookingState();

        expect(state.date).toBe('2027-01-22');
        expect(state.time).toBe('19:00');
        expect(state.adults).toBe('1');
        expect(state.children).toBe('0');
        expect(state.bookNowDisabled).toBe(true);
    });

    it('should allow the user to change the booking date', async () => {
        await experiencePage.setDate('2027-01-23');

        const state = await experiencePage.getBookingState();

        expect(state.date).toBe('2027-01-23');
    });

    it('should allow the user to select an available time', async () => {
        await experiencePage.selectTime('19:00');

        const state = await experiencePage.getBookingState();

        expect(state.time).toBe('19:00');
    });

    it('should allow the user to change guest numbers', async () => {
        await experiencePage.setGuestCounts(2, 1);

        const state = await experiencePage.getBookingState();

        expect(state.adults).toBe('2');
        expect(state.children).toBe('1');
    });

    it('should enable Book now when valid booking details are selected', async () => {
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

        const state = await experiencePage.getBookingState();

        expect(state.bookNowDisabled).toBe(false);
    });

    it('should retain booking details in the cart after refresh', async () => {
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
                timeout: 15000,
                timeoutMsg: 'Booking did not appear in the cart'
            }
        );

        await browser.refresh();

        await browser.waitUntil(
            async () => (await $('body').getText()).includes('test-event'),
            {
                timeout: 15000,
                timeoutMsg: 'Booking did not persist after refresh'
            }
        );

        const cartText = await $('body').getText();

        expect(cartText).toContain('test-event');
        expect(cartText).toContain('22 Jan 2027');
        expect(cartText).toContain('2 adults');
        expect(cartText).toContain('1 child');

        const reportDirectory = path.join(
            process.cwd(),
            'reports',
            'staging'
        );

        fs.mkdirSync(reportDirectory, { recursive: true });

        const reportPath = path.join(
            reportDirectory,
            'booking-result.json'
        );

        fs.writeFileSync(
            reportPath,
            JSON.stringify({
                url: await browser.getUrl(),
                bookingPersisted: true,
                bookingDetails: cartText
            }, null, 2)
        );

        console.log('Booking persistence saved:', reportPath);
    });
});
