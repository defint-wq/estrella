import { gql, type TypedDocumentNode } from "@apollo/client";
import type { PaymentStatus } from "../../../clinic/graphql";

interface UpdatePaymentStatusMutation {
  appointmentPaymentStatusUpdate: {
    _id: string;
    paymentStatus: PaymentStatus | null;
  };
}

interface UpdatePaymentStatusVariables {
  appointmentId: string;
  paymentStatus: PaymentStatus;
}

export const UPDATE_APPOINTMENT_PAYMENT_STATUS: TypedDocumentNode<
  UpdatePaymentStatusMutation,
  UpdatePaymentStatusVariables
> = gql`
  mutation UpdateAppointmentPaymentStatus(
    $appointmentId: ID!
    $paymentStatus: PaymentStatus!
  ) {
    appointmentPaymentStatusUpdate(
      appointmentId: $appointmentId
      paymentStatus: $paymentStatus
    ) {
      _id
      paymentStatus
    }
  }
`;
