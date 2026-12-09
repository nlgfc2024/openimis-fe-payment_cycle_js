import React, { useEffect, useState, useRef } from 'react';
import { makeStyles } from '@material-ui/styles';
import { connect, useSelector, useDispatch } from 'react-redux';
import {
  Form, Helmet, useTranslations, useModulesManager, useHistory, journalize, showPageFeedback, waitForMutation,
} from '@openimis/fe-core';
import _ from 'lodash';
import {
  EMPTY_STRING,
  MODULE_NAME,
  PAYMENT_CYCLE_ROUTE_PAYMENT_CYCLES,
  PAYMENT_CYCLE_STATUS,
} from '../constants';
import PaymentCycleHeadPanel from '../components/PaymentCycleHeadPanel';
import {
  clearPaymentCycle,
  createPaymentCycle,
  fetchPaymentCycle,
  updatePaymentCycle,
} from '../actions';
import PaymentCycleTab from '../components/PaymentCycleTab';
import { ACTION_TYPE } from '../reducer';
import { isEndDateBeforeStartDate } from '../utils/dates';

const useStyles = makeStyles((theme) => ({
  page: theme.page,
}));

function PaymentCyclePage({ paymentCycleUuid }) {
  const rights = useSelector((store) => store.core.user.i_user.rights ?? []);
  const classes = useStyles();
  const dispatch = useDispatch();
  const modulesManager = useModulesManager();
  const history = useHistory();
  const [editedPaymentCycle, setEditedPaymentCycle] = useState({});
  const [refresh, setRefresh] = useState('');
  const [clientMutationId, setClientMutationId] = useState(null);
  const [createdPaymentCycleStatus, setCreatedPaymentCycleStatus] = useState(null);
  const { formatMessage, formatMessageWithValues } = useTranslations(MODULE_NAME, modulesManager);
  const paymentCycle = useSelector((state) => state.paymentCycle.paymentCycle);
  const mutation = useSelector((state) => state?.paymentCycle?.mutation);
  const submittingMutation = useSelector((state) => state?.paymentCycle?.submittingMutation);

  const prevSubmittingMutationRef = useRef();

  useEffect(() => {
    if (prevSubmittingMutationRef.current && !submittingMutation) {
      dispatch(journalize(mutation));
      if (mutation?.actionType === ACTION_TYPE.CREATE_PAYMENT_CYCLE) {
        setClientMutationId(mutation.clientMutationId);
        setCreatedPaymentCycleStatus(editedPaymentCycle.status);
      } else if (mutation?.clientMutationId) {
        dispatch(fetchPaymentCycle(modulesManager, [`clientMutationId: "${mutation.clientMutationId}"`]));
      }
    }
  }, [submittingMutation, mutation, dispatch, modulesManager, editedPaymentCycle.status]);

  useEffect(() => {
    prevSubmittingMutationRef.current = submittingMutation;
  });

  useEffect(() => {
    if (!clientMutationId) return undefined;

    let cancelled = false;
    const waitForSuccessfulCreation = async () => {
      const result = await dispatch(waitForMutation(clientMutationId));
      if (cancelled) return;

      if (result?.status === 2) {
        const requiresApproval = createdPaymentCycleStatus === PAYMENT_CYCLE_STATUS.ACTIVE;
        dispatch(showPageFeedback({
          severity: 'success',
          title: formatMessage(`paymentCycle.create.success.${requiresApproval ? 'approval' : 'created'}.title`),
          message: formatMessage(`paymentCycle.create.success.${requiresApproval ? 'approval' : 'created'}.message`),
        }));
        const paymentCyclesRouteRef = modulesManager.getRef(PAYMENT_CYCLE_ROUTE_PAYMENT_CYCLES);
        history.replace(`/${paymentCyclesRouteRef}`);
      } else {
        setClientMutationId(null);
      }
    };

    waitForSuccessfulCreation();
    return () => { cancelled = true; };
  }, [clientMutationId, createdPaymentCycleStatus, dispatch, formatMessage, modulesManager, history]);
  const back = () => history.goBack();

  const titleParams = (paymentCycle) => ({
    code: paymentCycle?.code ?? EMPTY_STRING,
    name: paymentCycle?.name || paymentCycle?.code || EMPTY_STRING,
  });

  const clearDataOnPageUnmount = () => {
    dispatch(clearPaymentCycle());
  };

  const getPanels = () => {
    const panels = [];
    if (paymentCycleUuid) panels.push(PaymentCycleTab);
    return panels;
  };

  useEffect(() => {
    if (paymentCycleUuid) {
      dispatch(fetchPaymentCycle(modulesManager, [`id: "${paymentCycleUuid}"`]));
    }
    return clearDataOnPageUnmount;
  }, [paymentCycleUuid]);

  useEffect(() => {
    if (paymentCycle) {
      setEditedPaymentCycle(paymentCycle);
      setRefresh(mutation.clientMutationId);
      if (!paymentCycleUuid && paymentCycle?.id) {
        const paymentCycleRouteRef = modulesManager.getRef('paymentCycle.route.paymentCycle');
        history.replace(`/${paymentCycleRouteRef}/${paymentCycle.id}`);
      }
    }
  }, [paymentCycle]);

  const save = () => {
    if (paymentCycleUuid) {
      dispatch(updatePaymentCycle(
        editedPaymentCycle,
        formatMessageWithValues('paymentCycle.update.mutationLabel', titleParams(paymentCycle)),
      ));
    } else {
      dispatch(createPaymentCycle(
        editedPaymentCycle,
        formatMessageWithValues('paymentCycle.create.mutationLabel', titleParams(editedPaymentCycle)),
      ));
    }
  };

  const isNameValid = useSelector((state) => state.paymentCycle.validationFields?.paymentCycleName?.isValid);

  const isMandatoryFieldsEmpty = () => !(
    // code is auto-generated by the backend when left blank
    editedPaymentCycle?.name?.trim()
    && editedPaymentCycle?.startDate
    && editedPaymentCycle?.endDate
    && editedPaymentCycle?.status
  );

  const doesPaymentPlanChange = () => !_.isEqual(paymentCycle, editedPaymentCycle);

  const canSave = () => !isMandatoryFieldsEmpty()
    && (paymentCycleUuid || isNameValid)
    && !isEndDateBeforeStartDate(editedPaymentCycle)
    && doesPaymentPlanChange();

  return (
    <div className={classes.page}>
      <Helmet title={formatMessageWithValues('paymentCycle.PaymentCyclePage.title', titleParams(paymentCycle))} />
      <Form
        key={refresh}
        module="paymentCycle"
        title={formatMessageWithValues('paymentCycle.PaymentCyclePage.title', titleParams(paymentCycle))}
        titleParams={titleParams(paymentCycle)}
        openDirty
        edited={editedPaymentCycle}
        onEditedChanged={setEditedPaymentCycle}
        back={back}
        save={save}
        canSave={canSave}
        enableSaveButton={false}
        onFormSave={save}
        canSaveForm={canSave}
        HeadPanel={PaymentCycleHeadPanel}
        Panels={getPanels()}
        paymentCycleUuid={paymentCycleUuid}
        formatMessage={formatMessage}
        rights={rights}
        saveTooltip={formatMessage('saveButton.tooltip')}
        readOnly={paymentCycleUuid}
      />
    </div>
  );
}

const mapStateToProps = (state, props) => ({
  paymentCycleUuid: props.match.params.payment_cycle_uuid,
});

export default connect(mapStateToProps, null)(PaymentCyclePage);
