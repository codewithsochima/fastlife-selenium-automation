module.exports = async function tripsStage() {
    const tripId = 'd4b1b113-1520-46ad-9f26-1d327f4dd5ef';
    const eventId = 'd357b7f0-4738-4594-a16c-91300ce9eb91';

    // Account stage already authenticated this same browser session.
    await browser.url(`/trips/${tripId}/plan`);
    await $('main').waitForDisplayed({ timeout: 20000 });

    const friday = $('section[aria-labelledby="day-2027-01-22"]');
    await friday.waitForDisplayed({ timeout: 20000 });

    let activity = await friday.$('li[data-kind="EXPERIENCE"]');

    if (!(await activity.isExisting())) {
        const details = await friday.$('details');

        if (!(await details.getAttribute('open'))) {
            await details.$('summary').click();
        }

        const selects = await details.$$('select');
        await selects[0].selectByAttribute('value', eventId);

        await browser.waitUntil(async () =>
            (await details.$$('select')).length >= 5, {
            timeout: 10000,
            timeoutMsg: 'Trip activity controls did not load'
        });

        const updatedSelects = await details.$$('select');
        await updatedSelects[1].selectByAttribute('value', '19:00');

        activity = await friday.$('li[data-kind="EXPERIENCE"]');
        await activity.waitForDisplayed({ timeout: 10000 });
    }

    let transportFound = false;
    const labels = await activity.$$('label');

    for (const label of labels) {
        if ((await label.getText()).includes('I’ll arrange my own way back')) {
            const checkbox = await label.$('input[type="checkbox"]');
            if (!(await checkbox.isSelected())) {
                await checkbox.click();
            }
            transportFound = true;
            break;
        }
    }

    expect(transportFound).toBe(true);

    const saveButton = $('button*=Save plan');
    if (await saveButton.isEnabled()) {
        await saveButton.click();
    }

    await browser.refresh();
    await $('main').waitForDisplayed({ timeout: 20000 });

    const refreshedFriday = $('section[aria-labelledby="day-2027-01-22"]');
    await refreshedFriday.waitForDisplayed({ timeout: 20000 });

    const refreshedActivity = await refreshedFriday.$('li[data-kind="EXPERIENCE"]');
    await refreshedActivity.waitForDisplayed({ timeout: 20000 });

    const text = await refreshedActivity.getText();
    expect(text).toContain('test-event');
    expect(text).not.toContain('Add a night car');

    let confirmed = false;
    for (const label of await refreshedActivity.$$('label')) {
        if ((await label.getText()).includes('I’ll arrange my own way back')) {
            confirmed = await (await label.$('input[type="checkbox"]')).isSelected();
            break;
        }
    }

    expect(confirmed).toBe(true);
    console.log('Trips verified');
};
