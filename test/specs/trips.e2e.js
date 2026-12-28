describe('Fastlife saved trip verification', () => {
    it('should retain Friday activity and transport confirmation after refresh', async () => {
        const email = process.env.TEST_USER_EMAIL;
        const password = process.env.TEST_USER_PASSWORD;
        const tripId = 'd4b1b113-1520-46ad-9f26-1d327f4dd5ef';
        const eventId = 'd357b7f0-4738-4594-a16c-91300ce9eb91';

        await browser.url('/account');

        if (!(await $('body').getText()).includes(`Signed in as ${email}`)) {
            await $('main input[name="email"]').setValue(email);
            await $('main input[name="password"]').setValue(password);
            await $('main form button[type="submit"]').click();

            await browser.waitUntil(async () =>
                (await $('body').getText()).includes(`Signed in as ${email}`),
                { timeout: 15000 }
            );
        }

        await browser.url(`/trips/${tripId}/plan`);
        await $('main').waitForDisplayed();

        const friday = await $('section[aria-labelledby="day-2027-01-22"]');
        await friday.waitForDisplayed();

        let activity = await friday.$('li[data-kind="EXPERIENCE"]');

        if (!(await activity.isExisting())) {
            const details = await friday.$('details');

            if (!(await details.getAttribute('open'))) {
                await details.$('summary').click();
            }

            const selects = await details.$$('select');
            await selects[0].selectByAttribute('value', eventId);

            await browser.waitUntil(async () =>
                (await details.$$('select')).length >= 5,
                { timeout: 10000 }
            );

            const updatedSelects = await details.$$('select');
            await updatedSelects[1].selectByAttribute('value', '19:00');

            activity = await friday.$('li[data-kind="EXPERIENCE"]');
            await activity.waitForDisplayed({ timeout: 10000 });
        }

        const labels = await activity.$$('label');

        for (const label of labels) {
            if ((await label.getText()).includes('I’ll arrange my own way back')) {
                const checkbox = await label.$('input[type="checkbox"]');

                if (!(await checkbox.isSelected())) {
                    await checkbox.click();
                }
                break;
            }
        }

        const saveButton = await $('button*=Save plan');

        if (await saveButton.isEnabled()) {
            await saveButton.click();
            await browser.pause(1500);
        }

        await browser.refresh();
        await $('main').waitForDisplayed();

        const refreshedFriday = await $('section[aria-labelledby="day-2027-01-22"]');
        await refreshedFriday.waitForDisplayed();

        const refreshedActivity = await refreshedFriday.$('li[data-kind="EXPERIENCE"]');
        await refreshedActivity.waitForDisplayed({ timeout: 10000 });

        const text = await refreshedActivity.getText();
        expect(text).toContain('test-event');
        expect(text).not.toContain('Add a night car');

        const refreshedLabels = await refreshedActivity.$$('label');
        let confirmed = false;

        for (const label of refreshedLabels) {
            if ((await label.getText()).includes('I’ll arrange my own way back')) {
                confirmed = await (await label.$('input[type="checkbox"]')).isSelected();
                break;
            }
        }

        expect(confirmed).toBe(true);
    });
});