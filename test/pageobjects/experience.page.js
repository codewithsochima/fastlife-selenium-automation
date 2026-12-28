class ExperiencePage {
    get dateInput() {
        return $('input[type="date"]');
    }

    get timeSelect() {
        return $('select');
    }

    get guestInputs() {
        return $$('input[type="number"]');
    }

    get bookNowButton() {
        return $('button=Book now');
    }

    get addToCartButton() {
        return $('button=Add to cart');
    }

    async open() {
        await browser.url('/experiences/test-event');
    }

    async waitForPageLoad() {
        await browser.waitUntil(
            async () => {
                return await browser.execute(() => {
                    return document.readyState === 'complete';
                });
            },
            {
                timeout: 20000,
                timeoutMsg: 'Experience page did not finish loading'
            }
        );
    }

    async getBodyText() {
        return await $('body').getText();
    }

    async isBodyDisplayed() {
        return await $('body').isDisplayed();
    }

    async setDate(date) {
        await this.dateInput.setValue(date);
    }

    async selectTime(time) {
        await this.timeSelect.selectByAttribute('value', time);
    }

    async setGuestCounts(adults, children) {
        const inputs = await this.guestInputs;

        await inputs[0].setValue(String(adults));
        await inputs[1].setValue(String(children));
    }

    async getBookingState() {
        return await browser.execute(() => {
            const date = document.querySelector('input[type="date"]');
            const time = document.querySelector('select');
            const guests = document.querySelectorAll('input[type="number"]');

            const bookButton = Array.from(document.querySelectorAll('button'))
                .find(button => button.innerText.trim() === 'Book now');

            return {
                date: date?.value,
                time: time?.value,
                adults: guests[0]?.value,
                children: guests[1]?.value,
                bookNowDisabled: bookButton?.disabled
            };
        });
    }

    async clickBookNow() {
        await this.bookNowButton.click();
    }

    async getCurrentUrl() {
        return await browser.getUrl();
    }

    async getPageSnapshot() {
        return await browser.execute(() => {
            const controls = Array.from(
                document.querySelectorAll('button, input, select, a')
            ).map(element => ({
                tag: element.tagName,
                text: (element.innerText || element.textContent || '').trim(),
                type: element.getAttribute('type'),
                href: element.getAttribute('href'),
                disabled: element.disabled
            }));

            return {
                url: window.location.href,
                title: document.title,
                bodyText: document.body.innerText.slice(0, 6000),
                controls
            };
        });
    }
}

module.exports = new ExperiencePage();