import type {DoctorReviewDTO,DoctorReviewListDTO,ReviewStatus} from "@/types/admin.type";
const BACKEND=(process.env.NEXT_PUBLIC_BACKEND_URL||"http://localhost:10000").replace(/\/$/,"");
export class AdminApiError extends Error{constructor(public status:number,message:string){super(message);}}
async function request<T>(path:string,method="GET",data?:unknown,signal?:AbortSignal):Promise<T>{
 const response=await fetch(BACKEND+"/admin"+path,{method,credentials:"include",cache:"no-store",signal,...(data===undefined?{}:{headers:{"Content-Type":"application/json"},body:JSON.stringify(data)})});
 const body=await response.json().catch(()=>null);
 if(!response.ok)throw new AdminApiError(response.status,typeof body?.detail==="string"?body.detail:"요청을 처리하지 못했습니다.");
 if(!body?.success)throw new AdminApiError(502,"응답을 확인하지 못했습니다.");
 return body.data;
}
export const adminSessionApi=(signal?:AbortSignal)=>request<{username:string}>("/session","GET",undefined,signal);
export const adminLoginApi=(username:string,password:string)=>request("/login","POST",{username,password});
export const adminLogoutApi=()=>request("/logout","POST");
export const listDoctorsApi=(status:ReviewStatus,page:number,signal?:AbortSignal)=>request<DoctorReviewListDTO>("/doctors?status="+status+"&page="+page,"GET",undefined,signal);
export const doctorDetailApi=(id:number,signal?:AbortSignal)=>request<DoctorReviewDTO>("/doctors/"+id,"GET",undefined,signal);
export const doctorLicenseApi=(id:number,signal?:AbortSignal)=>request<{url:string;expires_in:number}>("/doctors/"+id+"/license-url","GET",undefined,signal);
export const reviewDoctorApi=(doctor:DoctorReviewDTO,decision:"APPROVED"|"REJECTED",reason:string)=>request<DoctorReviewDTO>("/doctors/"+doctor.id+"/review","POST",{decision,reason,submission_version:doctor.submission_version});

