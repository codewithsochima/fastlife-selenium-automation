class HomepagePage {
    get body() {
        return $('body');
    }

    get navigationLinks() {
        return $$('a[href]');
    }

    async open() {
        await browser.url('/');
    }

    async waitForPageLoad() {
        await browser.waitUntil(
            async () => {
                const state = await browser.execute(() => {
                    return document.readyState;
                });

                return state === 'complete';
            },
            {
                timeout: 15000,
                timeoutMsg: 'Homepage did not finish loading'
            }
        );
    }

    async getCurrentUrl() {
        return await browser.getUrl();
    }

    async getPageTitle() {
        return await browser.getTitle();
    }

    async isBodyDisplayed() {
        return await this.body.isDisplayed();
    }

    async getBodyText() {
        return await this.body.getText();
    }

    async getNavigationLinks() {
        return await this.navigationLinks;
    }
}

module.exports = new HomepagePage();