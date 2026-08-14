// Prices are stored as integer minor units (paise). 1 INR = 100 paise.
// Historical demo data used USD cents; multiply by an approximate INR
// conversion so seeded values render as realistic rupee amounts.
export const USD_TO_INR = 83;
export function formatPrice(cents) {
    const rupees = (cents * USD_TO_INR) / 100;
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(rupees);
}
/** Rupees typed by a seller -> the minor unit used by products.price_cents. */
export function rupeesToMinor(rupees) {
    return Math.round((rupees * 100) / USD_TO_INR);
}
/** products.price_cents -> rupees, for prefilling edit forms. */
export function minorToRupees(cents) {
    return Math.round((cents * USD_TO_INR) / 100);
}
export function formatDate(iso) {
    return new Date(iso).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    });
}
