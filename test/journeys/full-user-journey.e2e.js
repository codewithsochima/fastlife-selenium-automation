const homepageStage = require('./homepage.stage');
const experienceStage = require('./experience.stage');
const accountStage = require('./account.stage');
const tripsStage = require('./trips.stage');
const checkoutStage = require('./checkout.stage');
const paymentStage = require('./payment.stage');

describe('Fastlife Tourism - Full User Journey', function () {
    this.timeout(300000);

    it('should complete homepage to sandbox Payment received', async function () {
        this.timeout(300000);

        const booking = {
            date: '2027-01-22',
            time: '19:00',
            adults: 1,
            children: 0
        };

        await homepageStage();
        await experienceStage(booking);
        await accountStage();
        await tripsStage();
        const paymentContext = await checkoutStage();
        await paymentStage(paymentContext);
    });
});
