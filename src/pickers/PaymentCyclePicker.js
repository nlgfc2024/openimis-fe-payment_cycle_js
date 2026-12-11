import React, { useState } from 'react';
import { TextField, Tooltip } from '@material-ui/core';

import {
  Autocomplete, useModulesManager, useTranslations, useGraphqlQuery,
} from '@openimis/fe-core';
import { PAYMENT_CYCLE_STATUS, PAYMENT_CYCLES_QUANTITY_LIMIT } from '../constants';

// Cycles created before names existed were backfilled with their code, so the
// dates stay in the label to tell cycles apart.
export const paymentCycleLabel = (paymentCycle) => {
  const name = paymentCycle?.name || paymentCycle?.code || '';
  return paymentCycle?.startDate && paymentCycle?.endDate
    ? `${name} (${paymentCycle.startDate} – ${paymentCycle.endDate})`
    : name;
};

// Payment plan validity dates arrive as date-times; the filter takes a date.
const toDate = (value) => String(value).slice(0, 10);

function PaymentCyclePicker(props) {
  const {
    multiple,
    required,
    label,
    nullLabel,
    withLabel = false,
    placeholder,
    withPlaceholder = false,
    readOnly,
    value,
    onChange,
    filter,
    filterSelectedOptions,
    // Optional window, e.g. a payment plan's validity: only cycles that start on or
    // after startDateFrom and end on or before endDateTo are offered.
    startDateFrom,
    endDateTo,
  } = props;

  const modulesManager = useModulesManager();
  const [filters, setFilters] = useState({ isDeleted: false });
  const [currentString, setCurrentString] = useState('');
  const { formatMessage, formatMessageWithValues } = useTranslations('paymentCycle', modulesManager);

  const { isLoading, data, error } = useGraphqlQuery(
    `
    query PaymentCyclePicker(
    $search: String, $first: Int, $isDeleted: Boolean, $status: PaymentCycleStatus,
    $startDate_Gte: Date, $endDate_Lte: Date
    ) {
      paymentCycle(
        search: $search, first: $first, isDeleted: $isDeleted, status: $status,
        startDate_Gte: $startDate_Gte, endDate_Lte: $endDate_Lte
      ) {
        edges {
          node {
            id
            code
            name
            startDate
            endDate
          }
        }
      }
    }
  `,
    filters,
    { skip: true },
  );

  const paymentCycles = data?.paymentCycle?.edges.map((edge) => edge.node) ?? [];
  const shouldShowTooltip = paymentCycles?.length >= PAYMENT_CYCLES_QUANTITY_LIMIT && !value && !currentString;

  return (
    <Autocomplete
      multiple={multiple}
      error={error}
      readOnly={readOnly}
      options={paymentCycles ?? []}
      isLoading={isLoading}
      value={value}
      getOptionLabel={paymentCycleLabel}
      onChange={(value) => onChange(value, value ? paymentCycleLabel(value) : null)}
      setCurrentString={setCurrentString}
      filterOptions={filter}
      filterSelectedOptions={filterSelectedOptions}
      onInputChange={(search) => setFilters({
        first: PAYMENT_CYCLES_QUANTITY_LIMIT,
        search,
        isDeleted: false,
        status: PAYMENT_CYCLE_STATUS.ACTIVE,
        ...(startDateFrom && { startDate_Gte: toDate(startDateFrom) }),
        ...(endDateTo && { endDate_Lte: toDate(endDateTo) }),
      })}
      renderInput={(inputProps) => (
        <Tooltip
          title={
            shouldShowTooltip
              ? formatMessageWithValues('BenefitPlansPicker.aboveLimit', { limit: PAYMENT_CYCLES_QUANTITY_LIMIT })
              : ''
        }
        >
          <TextField
                        /* eslint-disable-next-line react/jsx-props-no-spreading */
            {...inputProps}
            required={required}
            label={(withLabel && (label || nullLabel)) || formatMessage('PaymentCycle')}
            placeholder={(withPlaceholder && placeholder) || formatMessage('PaymentCyclePicker.placeholder')}
          />
        </Tooltip>
      )}
    />
  );
}

export default PaymentCyclePicker;
