import { gql } from "@apollo/client";

export const APPOINTMENT_ADD = gql`
  mutation AppointmentAdd(
    $patientId: ID!
    $doctorId: ID!
    $startTime: DateTime!
    $endTime: DateTime!
    $diagnosis: String
    $serviceIds: [ID!]
    $totalAmount: Float
    $paymentStatus: PaymentStatus
  ) {
    appointmentAdd(
      patientId: $patientId
      doctorId: $doctorId
      startTime: $startTime
      endTime: $endTime
      diagnosis: $diagnosis
      serviceIds: $serviceIds
      totalAmount: $totalAmount
      paymentStatus: $paymentStatus
    ) {
      _id
      doctorId
      startTime
      endTime
      doctorName
      status
      diagnosis
      services {
        serviceId
        name
        price
      }
      totalAmount
      paymentStatus
    }
  }
`;
