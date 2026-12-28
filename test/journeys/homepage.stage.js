const homepagePage = require('../pageobjects/homepage.page');

module.exports = async function homepageStage() {
    await homepagePage.open();
    await homepagePage.waitForPageLoad();

    expect(await homepagePage.getCurrentUrl()).toContain(browser.options.baseUrl);
    expect(await homepagePage.isBodyDisplayed()).toBe(true);
    expect((await homepagePage.getBodyText()).trim().length).toBeGreaterThan(0);
    expect((await homepagePage.getPageTitle()).trim().length).toBeGreaterThan(0);
    expect((await homepagePage.getNavigationLinks()).length).toBeGreaterThan(0);

    console.log('Homepage verified');
};
