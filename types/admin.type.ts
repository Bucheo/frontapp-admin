export type ReviewStatus="PENDING"|"APPROVED"|"REJECTED";
export interface DoctorReviewDTO{
 id:number;doctor_name:string;doctor_email:string;doctor_phone:string;doctor_hospital:string;doctor_license_number:string|null;
 verification_status:ReviewStatus;submission_version:number;submitted_at:string|null;reviewed_at:string|null;rejection_reason:string|null;has_evidence:boolean;
 reviews?:{decision:ReviewStatus;reviewer:string;reason:string|null;submission_version:number;reviewed_at:string}[];
}
export interface DoctorReviewListDTO{items:DoctorReviewDTO[];total:number;page:number;page_size:number;}

