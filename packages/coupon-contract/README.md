# @tinkerbell/coupon-contract

Versioned wire contract for the server-to-server public coupon feed shared by the Consumer and Merchant applications.

## v1 scope

`src/v1.ts` defines strict request, response, error, store, coupon, targeting, benefit and media schemas. The feed producer must filter to approved/active stores, published/active coupons, KST-valid dates, and remaining claim capacity greater than zero. `remainingQuantity` means remaining claim slots: `max(0, issueQuantity × distributionMultiplier − issuedCount)`, decremented atomically on successful claim, not on redemption.

Rate and fixed-amount benefits use the approved Merchant rule: calculate percentage discount with `Math.round`, cap the discount at the original price, subtract it from the original price, then round the displayed rate. A gift is a distinct `gift` benefit with the `증정` label; it is not represented as a false 100% discount.

Store address/region and coupon targeting are distinct. Targeting uses canonical official administrative-region codes only. The public schema contains no raw latitude/longitude, distance, or radius targeting fields. It validates official code membership, date shape, active status, nonzero claim capacity, HTTPS URL syntax, and strict public-field boundaries. The feed producer must additionally verify store approval, media ownership/permanence, and valid KST publication windows.

The public schema intentionally excludes PINs, internal database IDs, registration data, membership/settlement fields, encrypted phone fields, phone numbers, and business hours. Error responses expose stable codes only, not free-form internal messages.

This package only validates the contract. It does not implement or expose a feed endpoint, authenticate service calls, mutate coupons, connect a database, or deploy anything.
