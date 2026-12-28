const homepagePage = require('../pageobjects/homepage.page');

describe('Fastlife Tourism - Homepage', () => {
    beforeEach(async () => {
        await homepagePage.open();
        await homepagePage.waitForPageLoad();
    });

    it('should open the Fastlife Tourism homepage', async () => {
        const currentUrl = await homepagePage.getCurrentUrl();
        const baseUrl = browser.options.baseUrl;

        expect(currentUrl).toContain(baseUrl);
    });

    it('should load the homepage successfully', async () => {
        await expect(await homepagePage.isBodyDisplayed()).toBe(true);
    });

    it('should display the homepage content', async () => {
        const bodyText = await homepagePage.getBodyText();

        expect(bodyText.trim().length).toBeGreaterThan(0);
    });

    it('should have a valid page title', async () => {
        const title = await homepagePage.getPageTitle();

        expect(title.trim().length).toBeGreaterThan(0);
    });

    it('should display at least one clickable navigation link', async () => {
        const links = await homepagePage.getNavigationLinks();

        expect(links.length).toBeGreaterThan(0);
    });
});