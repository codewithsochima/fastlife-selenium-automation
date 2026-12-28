
describe('Fastlife Tourism - Account Sign In', () => {
    it('should sign in with the registered test account', async () => {
        const email = process.env.TEST_USER_EMAIL;
        const password = process.env.TEST_USER_PASSWORD;

        if (!email || !password) {
            throw new Error('Test account credentials are missing from .env');
        }

        await browser.url('/account');

        await browser.waitUntil(
            async () => (await $('body').getText()).length > 0,
            {
                timeout: 20000,
                timeoutMsg: 'Account page did not load'
            }
        );

        const signedIn = (await $('body').getText()).includes('Signed in as');

        if (signedIn) {
            const signOutTag = await browser.execute(() => {
                const element = Array.from(
                    document.querySelectorAll('button, a')
                ).find(item => item.innerText.trim() === 'Sign out');

                return element ? element.tagName : null;
            });

            if (signOutTag === 'BUTTON') {
                await $('button=Sign out').click();
            } else if (signOutTag === 'A') {
                await $('a=Sign out').click();
            }

            await browser.waitUntil(
                async () => {
                    return (await $('body').getText()).includes('Sign in');
                },
                {
                    timeout: 15000,
                    timeoutMsg: 'Could not sign out of the test account'
                }
            );
        }

        await browser.waitUntil(
            async () => await $('main form').isExisting(),
            {
                timeout: 15000,
                timeoutMsg: 'Sign-in form did not appear'
            }
        );

        await $('main input[name="email"]').setValue(email);
        await $('main input[name="password"]').setValue(password);

        await $('main form button[type="submit"]').click();

        await browser.waitUntil(
            async () => {
                return (await $('body').getText()).includes(`Signed in as ${email}`);
            },
            {
                timeout: 20000,
                timeoutMsg: 'Test account sign-in was unsuccessful'
            }
        );

        const result = {
            email,
            signedIn: true,
            accountPage: await browser.getUrl(),
            accountText: await $('body').getText()
        };

        const fs = require('fs');
        const path = require('path');

        const reportDirectory = path.join(
            process.cwd(),
            'reports',
            'staging'
        );

        fs.mkdirSync(reportDirectory, { recursive: true });

        fs.writeFileSync(
            path.join(reportDirectory, 'login-result.json'),
            JSON.stringify(result, null, 2)
        );

        console.log('Login verification successful:', email);

        expect(result.signedIn).toBe(true);
    });
});
