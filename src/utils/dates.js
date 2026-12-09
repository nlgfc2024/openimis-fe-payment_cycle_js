// Dates are ISO strings (YYYY-MM-DD), so string comparison orders them correctly.
// eslint-disable-next-line import/prefer-default-export
export const isEndDateBeforeStartDate = (paymentCycle) => Boolean(
  paymentCycle?.startDate && paymentCycle?.endDate && paymentCycle.endDate < paymentCycle.startDate,
);
