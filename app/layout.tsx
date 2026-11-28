import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
const pretendard=localFont({src:[{path:"../public/fonts/Pretendard-Regular.woff2",weight:"400"},{path:"../public/fonts/Pretendard-SemiBold.woff2",weight:"600"},{path:"../public/fonts/Pretendard-Bold.woff2",weight:"700"}],variable:"--font-pretendard-local",display:"swap"});
export const metadata:Metadata={title:"NESTEP 관리자",robots:{index:false,follow:false},referrer:"no-referrer"};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="ko" className={pretendard.variable}><body className="min-w-280 bg-[#F3F7FA] font-sans text-[#294451]">{children}</body></html>;}

