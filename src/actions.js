import {
  graphql, formatMutation, formatQuery, formatPageQueryWithCount, graphqlWithVariables, formatGQLString,
} from '@openimis/fe-core';
import {
  CLEAR, ERROR, REQUEST, SUCCESS, VALID,
} from './utils/action-type';
import { ACTION_TYPE, MUTATION_SERVICE } from './reducer';

const PAYMENT_CYCLE_FULL_PROJECTION = () => [
  'id',
  'code',
  'name',
  'startDate',
  'endDate',
  'status',
];

const DEDUPLICATION_SUMMARY_FULL_PROJECTION = () => [
  'rows {count, ids, columnValues}',
];

// eslint-disable-next-line import/prefer-default-export
export function fetchDeduplicationSummary(params) {
  const payload = formatQuery('benefitDeduplicationSummary', params, DEDUPLICATION_SUMMARY_FULL_PROJECTION());
  return graphql(payload, ACTION_TYPE.GET_DEDUPLICATION_BENEFIT_SUMMARY);
}

export function fetchGlobalSchema() {
  const query = `
    query {
      globalSchema {
        schema
      }
    }
  `;
  return graphql(query, ACTION_TYPE.FETCH_GLOBAL_SCHEMA);
}

function formatPaymentCycleGQL(paymentCycle) {
  return `
    ${paymentCycle?.id ? `id: "${paymentCycle.id}"` : ''}
    ${paymentCycle?.code ? `code: "${formatGQLString(paymentCycle.code)}"` : ''}
    ${paymentCycle?.name ? `name: "${formatGQLString(paymentCycle.name.trim())}"` : ''}
    ${paymentCycle?.startDate ? `startDate: "${formatGQLString(paymentCycle.startDate)}"` : ''}
    ${paymentCycle?.endDate ? `endDate: "${formatGQLString(paymentCycle.endDate)}"` : ''}
    ${paymentCycle?.status ? `status: ${formatGQLString(paymentCycle.status)}` : ''}`;
}

export function createPaymentCycle(paymentCycle, clientMutationLabel) {
  const mutation = formatMutation(
    MUTATION_SERVICE.PAYMENT_CYCLE.CREATE,
    formatPaymentCycleGQL(paymentCycle),
    clientMutationLabel,
  );
  const requestedDateTime = new Date();
  return graphql(
    mutation.payload,
    [REQUEST(ACTION_TYPE.MUTATION), SUCCESS(ACTION_TYPE.CREATE_PAYMENT_CYCLE), ERROR(ACTION_TYPE.MUTATION)],
    {
      actionType: ACTION_TYPE.CREATE_PAYMENT_CYCLE,
      clientMutationId: mutation.clientMutationId,
      clientMutationLabel,
      requestedDateTime,
    },
  );
}

export function updatePaymentCycle(paymentCycle, clientMutationLabel) {
  const mutation = formatMutation(
    MUTATION_SERVICE.PAYMENT_CYCLE.UPDATE,
    formatPaymentCycleGQL(paymentCycle),
    clientMutationLabel,
  );
  const requestedDateTime = new Date();
  return graphql(
    mutation.payload,
    [REQUEST(ACTION_TYPE.MUTATION), SUCCESS(ACTION_TYPE.UPDATE_PAYMENT_CYCLE), ERROR(ACTION_TYPE.MUTATION)],
    {
      actionType: ACTION_TYPE.UPDATE_PAYMENT_CYCLE,
      clientMutationId: mutation.clientMutationId,
      clientMutationLabel,
      requestedDateTime,
    },
  );
}

export function fetchPaymentCycles(modulesManager, params) {
  const payload = formatPageQueryWithCount('paymentCycle', params, PAYMENT_CYCLE_FULL_PROJECTION());
  return graphql(payload, ACTION_TYPE.SEARCH_PAYMENT_CYCLES);
}

export function fetchPaymentCycle(modulesManager, params) {
  const payload = formatPageQueryWithCount('paymentCycle', params, PAYMENT_CYCLE_FULL_PROJECTION(modulesManager));
  return graphql(payload, ACTION_TYPE.GET_PAYMENT_CYCLE);
}

export const clearPaymentCycle = () => (dispatch) => {
  dispatch({
    type: CLEAR(ACTION_TYPE.GET_PAYMENT_CYCLE),
  });
};

export const clearPaymentCycleBills = () => (dispatch) => {
  dispatch({
    type: CLEAR(ACTION_TYPE.GET_PAYMENT_CYCLE_BILLS),
  });
};

export function codeValidationCheck(mm, variables) {
  return graphqlWithVariables(
    `
    query ($code: String!) {
      paymentCycleCodeValidity(code: $code) {
        isValid
        errorCode
        errorMessage
      }
    }
    `,
    variables,
    ACTION_TYPE.PAYMENT_CYCLE_CODE_VALIDATION_FIELDS,
  );
}

export function codeSetValid() {
  return (dispatch) => {
    dispatch({ type: VALID(ACTION_TYPE.PAYMENT_CYCLE_CODE_VALIDATION_FIELDS) });
  };
}

export function codeValidationClear() {
  return (dispatch) => {
    dispatch({ type: CLEAR(ACTION_TYPE.PAYMENT_CYCLE_CODE_VALIDATION_FIELDS) });
  };
}

export function nameValidationCheck(mm, variables) {
  return graphqlWithVariables(
    `
    query ($paymentCycleName: String!, $paymentCycleUuid: String) {
      paymentCycleNameValidity(name: $paymentCycleName, uuid: $paymentCycleUuid) {
        isValid
        errorCode
        errorMessage
      }
    }
    `,
    variables,
    ACTION_TYPE.PAYMENT_CYCLE_NAME_VALIDATION_FIELDS,
  );
}

export function nameSetValid() {
  return (dispatch) => {
    dispatch({ type: VALID(ACTION_TYPE.PAYMENT_CYCLE_NAME_VALIDATION_FIELDS) });
  };
}

export function nameValidationClear() {
  return (dispatch) => {
    dispatch({ type: CLEAR(ACTION_TYPE.PAYMENT_CYCLE_NAME_VALIDATION_FIELDS) });
  };
}

function formatDeduplicationTasksMutation(summary, paymentCycle) {
  if (!summary || !Array.isArray(summary)) {
    return '';
  }

  const formattedSummary = summary.map((item) => {
    const keyValuePairs = Object.entries(item)
      .map(([key, value]) => `${key}: ${JSON.stringify(value)}`)
      .join(', ');

    return `{ ${keyValuePairs} }`;
  });

  return `summary: [${formattedSummary.join(', ')}], paymentCycle: "${paymentCycle}"`;
}

export function createDeduplicationTasks(summary, paymentCycle, clientMutationLabel) {
  const mutation = formatMutation(
    'createDeduplicationPaymentTasks',
    formatDeduplicationTasksMutation(summary, paymentCycle),
    clientMutationLabel,
  );
  const requestedDateTime = new Date();
  return graphql(
    mutation.payload,
    // eslint-disable-next-line max-len
    [REQUEST(ACTION_TYPE.MUTATION), SUCCESS(ACTION_TYPE.CREATE_PAYMENT_DEDUPLICATION_TASKS), ERROR(ACTION_TYPE.MUTATION)],
    {
      actionType: ACTION_TYPE.CREATE_PAYMENT_DEDUPLICATION_TASKS,
      clientMutationId: mutation.clientMutationId,
      clientMutationLabel,
      requestedDateTime,
    },
  );
}
