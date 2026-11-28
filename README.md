# NESTEP 의료진 검토 관리자

의료진 기본정보와 면허증 이미지를 확인하고 승인·반려하는 별도 Next.js 앱입니다. 기존 일반 사용자·의료진 프론트와 프로젝트를 분리했습니다.

```powershell
npm install
npm run dev
```

접속: http://localhost:3002

백엔드는 http://localhost:10000이 기본값입니다. 바꾸려면 `.env.local`에 `NEXT_PUBLIC_BACKEND_URL`을 설정합니다. 관리자 비밀번호는 프론트 환경변수에 넣지 않습니다.

관리자 로그인 정보는 백엔드의 `.admin-local-credentials.txt`에서 확인합니다. 이 파일과 `.env`는 Git에 포함하지 않습니다.

검토 대기/승인/반려 목록, 페이지 이동, 신청 상세·면허증 조회, 반려 사유, 제출 차수와 검토 이력을 제공합니다. 면허증 링크가 만료되면 이미지 새로고침을 누릅니다.

화면 제어와 별도로 모든 관리자 API가 백엔드 관리자 세션을 확인합니다. 실제 의료진 자격 확인 책임은 검토자에게 있으며 자동 면허번호 조회는 구현하지 않았습니다.

스타일은 Tailwind CSS, 폰트는 Pretendard를 사용합니다. 설치 시 확인된 Next.js 취약점은 16.4.6 패치로 해소했습니다.

```powershell
npm run typecheck
npm run build
```
