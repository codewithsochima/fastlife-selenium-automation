module.exports = async function accountStage() {
    const email = process.env.TEST_USER_EMAIL;
    const password = process.env.TEST_USER_PASSWORD;

    if (!email || !password) {
        throw new Error('TEST_USER_EMAIL or TEST_USER_PASSWORD is missing from .env');
    }

    await browser.url('/account');

    await browser.waitUntil(async () => {
        const text = await $('body').getText();
        return text.includes('Signed in as') ||
            await $('main form').isExisting();
    }, {
        timeout: 20000,
        timeoutMsg: 'Account page did not load'
    });

    const accountText = await $('body').getText();

    if (!accountText.includes(`Signed in as ${email}`)) {
        // If another account is already signed in, fail rather than
        // silently paying with the wrong account or disturbing cart state.
        if (accountText.includes('Signed in as')) {
            throw new Error('A different account is signed in. Use the intended staging test account.');
        }

        await $('main input[name="email"]').setValue(email);
        await $('main input[name="password"]').setValue(password);
        await $('main form button[type="submit"]').click();

        await browser.waitUntil(async () =>
            (await $('body').getText()).includes(`Signed in as ${email}`), {
            timeout: 20000,
            timeoutMsg: 'Test account sign-in was unsuccessful'
        });
    }

    expect(await $('body').getText()).toContain(`Signed in as ${email}`);
    console.log('Account verified');
};
