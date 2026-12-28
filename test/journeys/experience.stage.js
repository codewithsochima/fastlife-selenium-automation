const fs = require('fs');
const path = require('path');
const experiencePage = require('../pageobjects/experience.page');

module.exports = async function experienceStage(booking) {
    await experiencePage.open();
    await experiencePage.waitForPageLoad();

    await experiencePage.setDate(booking.date);
    await experiencePage.selectTime(booking.time);
    await experiencePage.setGuestCounts(booking.adults, booking.children);

    await browser.waitUntil(async () => {
        const state = await experiencePage.getBookingState();
        return state.date === booking.date &&
            state.time === booking.time &&
            state.adults === String(booking.adults) &&
            state.children === String(booking.children) &&
            state.bookNowDisabled === false;
    }, {
        timeout: 15000,
        timeoutMsg: 'Booking details were not applied or Book now is disabled'
    });

    await experiencePage.clickBookNow();

    await browser.waitUntil(async () =>
        (await browser.getUrl()).includes('/cart'), {
        timeout: 20000,
        timeoutMsg: 'Cart did not open'
    });

    await browser.waitUntil(async () =>
        (await $('body').getText()).includes('test-event'), {
        timeout: 20000,
        timeoutMsg: 'Booking did not appear in cart'
    });

    await browser.refresh();

    await browser.waitUntil(async () =>
        (await $('body').getText()).includes('test-event'), {
        timeout: 20000,
        timeoutMsg: 'Booking did not persist after refresh'
    });

    const cartText = await $('body').getText();
    expect(cartText).toContain('test-event');
    expect(cartText).toContain('22 Jan 2027');
    expect(cartText).toContain('1 adult');
    expect(cartText).not.toContain('2 adults');
    expect(cartText).not.toContain('1 child');

    const reportDirectory = path.join(process.cwd(), 'reports', 'staging');
    fs.mkdirSync(reportDirectory, { recursive: true });
    fs.writeFileSync(
        path.join(reportDirectory, 'journey-booking-result.json'),
        JSON.stringify({ ...booking, cartText }, null, 2)
    );

    console.log('Experience and cart verified');
};
