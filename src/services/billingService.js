/**
 * Layer 2: Service Component Layer
 * Handles the calculation of costs, taxes, and dynamic rates.
 */

const RATE_PER_KWH = 2.50; // Dynamic rate could be fetched from a DB later
const TAX_RATE = 0.05;    // 5% Grid Tax

function calculateTradeTotal(kwh) {
    const subtotal = kwh * RATE_PER_KWH;
    const tax = subtotal * TAX_RATE;
    const total = subtotal + tax;

    return {
        unitPrice: RATE_PER_KWH,
        subtotal: subtotal.toFixed(2),
        tax: tax.toFixed(2),
        total: total.toFixed(2)
    };
}

module.exports = { calculateTradeTotal };