export type ReviewStatus="PENDING"|"APPROVED"|"REJECTED";
export type AnalysisLevel="REVIEW"|"NO_SIGNAL"|"UNAVAILABLE";
export interface LicenseAnalysisDTO{
 level:AnalysisLevel;analyzed_at:string;
 metadata:{level:AnalysisLevel;reasons:{stage:string;code:string;message:string}[];analyzer_version:string};
 model:{status:"DONE"|"SKIPPED"|"FAILED";version:string|null;result:{label:string;label_name:string;scores:Record<string,number>}|null};
}
export interface DoctorReviewDTO{
 license_analysis?:LicenseAnalysisDTO|null;
 id:number;doctor_name:string;doctor_email:string;doctor_phone:string;doctor_hospital:string;doctor_license_number:string|null;
 verification_status:ReviewStatus;submission_version:number;submitted_at:string|null;reviewed_at:string|null;rejection_reason:string|null;has_evidence:boolean;
 reviews?:{decision:ReviewStatus;reviewer:string;reason:string|null;submission_version:number;reviewed_at:string}[];
}
export interface DoctorReviewListDTO{items:DoctorReviewDTO[];total:number;page:number;page_size:number;}
