import { gql, type TypedDocumentNode } from "@apollo/client";
import type {
  PatientsQuery,
  PatientsQueryVariables,
} from "../../types/patient";

export const GET_PATIENTS: TypedDocumentNode<
  PatientsQuery,
  PatientsQueryVariables
> = gql`
  query GetPatients($page: Int, $perPage: Int, $search: String) {
    patients(page: $page, perPage: $perPage, search: $search) {
      list {
        _id
        registrationNumber   
        firstName
        lastName
        age
        sex                  
        appointments {
          _id
          doctorId
          startTime
          endTime            
          doctorName
          status
          diagnosis
          diagnosisCode
          diagnosisName
          examinationNotes
          symptoms
          treatment
          services {
            serviceId
            name
            price
          }
          totalAmount
          paymentStatus
        }
      }
      pageInfo {
        totalPages
        currentPage
        hasNextPage
        hasPreviousPage
      }
      totalCount
    }
  }
`;