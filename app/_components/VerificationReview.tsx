"use client";

import Image from "next/image";
import { useEffect, useState, type FormEvent } from "react";
import {
    AdminApiError,
    adminSessionApi,
    adminLoginApi,
    adminLogoutApi,
    listDoctorsApi,
    doctorDetailApi,
    doctorLicenseApi,
    reviewDoctorApi,
} from "@/api/admin.api";
import type {
    DoctorReviewDTO,
    DoctorReviewListDTO,
    ReviewStatus,
} from "@/types/admin.type";
import LicenseAnalysisPanel from "./LicenseAnalysisPanel";

const labels: Record<ReviewStatus, string> = {
    PENDING: "검토 대기",
    APPROVED: "승인 완료",
    REJECTED: "반려",
};
const inputClass =
    "w-full rounded-xl border border-[#DCE5EC] bg-white px-4 py-3 text-sm outline-none focus:border-[#1B3E59] focus:ring-2 focus:ring-[#1B3E59]/10";
const buttonClass =
    "rounded-xl bg-[#1B3E59] px-5 py-3 text-sm font-semibold text-white disabled:opacity-40";
function date(value: string | null) {
    return value ? new Date(value).toLocaleString("ko-KR") : "—";
}

export default function VerificationReview() {
    const [auth, setAuth] = useState<"checking" | "guest" | "ready">(
        "checking",
    );
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [filter, setFilter] = useState<ReviewStatus>("PENDING");
    const [page, setPage] = useState(1);
    const [refresh, setRefresh] = useState(0);
    const [list, setList] = useState<DoctorReviewListDTO | null>(null);
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [detail, setDetail] = useState<DoctorReviewDTO | null>(null);
    const [imageUrl, setImageUrl] = useState("");
    const [imageError, setImageError] = useState("");
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [busy, setBusy] = useState(false);
    const [listLoading, setListLoading] = useState(false);
    const [reason, setReason] = useState("");
    const [confirmed, setConfirmed] = useState(false);

    function fail(cause: unknown) {
        if (cause instanceof AdminApiError && cause.status === 401) {
            setAuth("guest");
            setList(null);
            setDetail(null);
            setImageUrl("");
        }
        setError(
            cause instanceof Error
                ? cause.message
                : "요청을 처리하지 못했습니다.",
        );
    }
    useEffect(() => {
        const controller = new AbortController();
        adminSessionApi(controller.signal)
            .then((r) => {
                if (!controller.signal.aborted) {
                    setUsername(r.username);
                    setAuth("ready");
                }
            })
            .catch((cause) => {
                if (!controller.signal.aborted) {
                    setAuth("guest");
                    if (
                        !(
                            cause instanceof AdminApiError &&
                            cause.status === 401
                        )
                    )
                        setError("관리자 서버에 연결하지 못했습니다.");
                }
            });
        return () => controller.abort();
    }, []);

    useEffect(() => {
        if (auth !== "ready") return;
        const controller = new AbortController();
        Promise.resolve().then(() => {
            if (!controller.signal.aborted) setListLoading(true);
        });
        listDoctorsApi(filter, page, controller.signal)
            .then((result) => {
                if (!controller.signal.aborted) {
                    setList(result);
                    setSelectedId((old) =>
                        result.items.some((d) => d.id === old)
                            ? old
                            : (result.items[0]?.id ?? null),
                    );
                }
            })
            .catch((cause) => {
                if (!controller.signal.aborted) fail(cause);
            })
            .finally(() => {
                if (!controller.signal.aborted) setListLoading(false);
            });
        return () => controller.abort();
    }, [auth, filter, page, refresh]);

    useEffect(() => {
        if (auth !== "ready" || selectedId === null) return;
        const controller = new AbortController();
        doctorDetailApi(selectedId, controller.signal)
            .then(async (result) => {
                if (controller.signal.aborted) return;
                setDetail(result);
                setReason("");
                setConfirmed(false);
                setImageUrl("");
                setImageError("");
                if (result.has_evidence) {
                    try {
                        const image = await doctorLicenseApi(
                            result.id,
                            controller.signal,
                        );
                        if (!controller.signal.aborted) setImageUrl(image.url);
                    } catch (cause) {
                        if (!controller.signal.aborted)
                            setImageError(
                                cause instanceof Error
                                    ? cause.message
                                    : "이미지를 불러오지 못했습니다.",
                            );
                    }
                }
            })
            .catch((cause) => {
                if (!controller.signal.aborted) fail(cause);
            });
        return () => controller.abort();
    }, [auth, selectedId, refresh]);

    async function login(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setBusy(true);
        setError("");
        try {
            await adminLoginApi(username, password);
            setPassword("");
            setAuth("ready");
        } catch (cause) {
            fail(cause);
        } finally {
            setBusy(false);
        }
    }
    async function logout() {
        setBusy(true);
        try {
            await adminLogoutApi();
            setAuth("guest");
            setDetail(null);
            setImageUrl("");
            setList(null);
            setNotice("");
        } catch (cause) {
            fail(cause);
        } finally {
            setBusy(false);
        }
    }
    async function decide(decision: "APPROVED" | "REJECTED") {
        if (!detail || busy) return;
        if (decision === "REJECTED" && !reason.trim()) {
            setError("반려 사유를 입력해 주세요.");
            return;
        }
        setBusy(true);
        setError("");
        setNotice("");
        try {
            await reviewDoctorApi(detail, decision, reason);
            setDetail(null);
            setImageUrl("");
            setNotice(
                decision === "APPROVED"
                    ? "의료진을 승인했습니다."
                    : "반려 사유를 저장했습니다.",
            );
            setRefresh((v) => v + 1);
        } catch (cause) {
            fail(cause);
        } finally {
            setBusy(false);
        }
    }

    if (auth === "checking")
        return (
            <main role="status" className="p-16 text-center">
                관리자 로그인 상태를 확인하고 있습니다.
            </main>
        );
    if (auth === "guest")
        return (
            <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-16">
                <p className="text-sm font-semibold text-[#168E88]">
                    NESTEP 관리자
                </p>
                <h1 className="mt-4 text-3xl font-bold">의료진 자격 검토</h1>
                <p className="mt-4 text-sm leading-7 text-[#738A97]">
                    관리자 계정으로 로그인해 제출 정보와 면허증을 확인합니다.
                </p>
                <form
                    onSubmit={login}
                    className="mt-8 space-y-5 rounded-2xl border border-[#E1E9EF] bg-white p-8">
                    <label className="block text-sm">
                        관리자 아이디
                        <input
                            autoComplete="username"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            required
                            className={`${inputClass} mt-2`}
                        />
                    </label>
                    <label className="block text-sm">
                        비밀번호
                        <input
                            type="password"
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            className={`${inputClass} mt-2`}
                        />
                    </label>
                    {error && (
                        <p role="alert" className="text-sm text-red-700">
                            {error}
                        </p>
                    )}
                    <button className={`${buttonClass} w-full`} disabled={busy}>
                        {busy ? "로그인 중…" : "관리자 로그인"}
                    </button>
                </form>
            </main>
        );

    return (
        <>
            <header className="flex h-20 items-center justify-between bg-[#1B3E59] px-10 text-white">
                <div className="flex items-center gap-5">
                    <span className="text-xl font-bold">NESTEP</span>
                    <span className="border-l border-white/20 pl-5 text-sm text-[#C5D8E6]">
                        관리자 · 의료진 자격 검토
                    </span>
                </div>
                <button
                    disabled={busy}
                    onClick={logout}
                    className="text-sm text-[#C5D8E6]">
                    {username} · 로그아웃
                </button>
            </header>
            <main className="mx-auto max-w-480 px-10 py-9">
                <div className="flex items-end justify-between">
                    <div>
                        <h1 className="text-3xl font-bold">의료진 가입 신청</h1>
                        <p className="mt-3 text-sm text-[#738A97]">
                            실명·소속·면허번호와 면허증을 대조한 뒤 승인하거나
                            보완을 요청하세요.
                        </p>
                    </div>
                    <button
                        disabled={busy}
                        onClick={() => {
                            setError("");
                            setRefresh((v) => v + 1);
                        }}
                        className="rounded-xl border border-[#DCE5EC] bg-white px-5 py-3 text-sm">
                        새로고침
                    </button>
                </div>
                <nav aria-label="검토 상태" className="mt-8 flex gap-3">
                    {(Object.keys(labels) as ReviewStatus[]).map((status) => (
                        <button
                            key={status}
                            onClick={() => {
                                setFilter(status);
                                setPage(1);
                                setSelectedId(null);
                                setDetail(null);
                                setImageUrl("");
                                setNotice("");
                                setError("");
                            }}
                            disabled={busy}
                            aria-pressed={filter === status}
                            className={`rounded-xl px-5 py-3 text-sm font-semibold ${filter === status ? "bg-[#1B3E59] text-white" : "border border-[#DCE5EC] bg-white text-[#738A97]"}`}>
                            {labels[status]}
                        </button>
                    ))}
                </nav>
                {error && (
                    <p
                        role="alert"
                        className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">
                        {error}
                    </p>
                )}
                {notice && (
                    <p
                        role="status"
                        className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">
                        {notice}
                    </p>
                )}
                <div className="mt-6 grid grid-cols-[340px_minmax(0,1fr)] items-start gap-6">
                    <section className="overflow-hidden rounded-2xl border border-[#E1E9EF] bg-white">
                        <div className="border-b border-[#E8EEF2] px-5 py-5 text-sm font-semibold">
                            {labels[filter]}{" "}
                            <span className="ml-2 text-[#738A97]">
                                {list?.total ?? 0}건
                            </span>
                        </div>
                        {listLoading && (
                            <p
                                role="status"
                                className="p-5 text-sm text-[#738A97]">
                                불러오는 중…
                            </p>
                        )}
                        {!listLoading && list?.items.length === 0 && (
                            <p className="p-6 text-sm text-[#738A97]">
                                해당 상태의 신청이 없습니다.
                            </p>
                        )}
                        {list?.items.map((d) => (
                            <button
                                key={d.id}
                                disabled={busy}
                                onClick={() => {
                                    if (selectedId === d.id) return;
                                    setDetail(null);
                                    setImageUrl("");
                                    setSelectedId(d.id);
                                    setError("");
                                }}
                                className={`block w-full border-b border-[#EEF2F5] px-5 py-5 text-left ${selectedId === d.id ? "bg-[#EDF5F8]" : "hover:bg-[#F8FAFC]"}`}>
                                <span className="font-semibold">
                                    {d.doctor_name}
                                </span>
                                <span className="ml-2 text-xs text-[#738A97]">
                                    #{d.id}
                                </span>
                                <span className="mt-2 block text-sm">
                                    {d.doctor_hospital}
                                </span>
                                <span className="mt-2 block text-xs text-[#8A9DA9]">
                                    {date(d.submitted_at)}
                                </span>
                            </button>
                        ))}
                        <div className="flex items-center justify-between p-4 text-xs">
                            <button
                                disabled={page === 1 || listLoading}
                                onClick={() => setPage((v) => v - 1)}
                                className="disabled:opacity-30">
                                이전
                            </button>
                            <span>{page}페이지</span>
                            <button
                                disabled={
                                    !list ||
                                    page * 20 >= list.total ||
                                    listLoading
                                }
                                onClick={() => setPage((v) => v + 1)}
                                className="disabled:opacity-30">
                                다음
                            </button>
                        </div>
                    </section>
                    {detail ? (
                        <section className="rounded-2xl border border-[#E1E9EF] bg-white p-7">
                            <div className="flex justify-between">
                                <h2 className="text-xl font-bold">
                                    {detail.doctor_name} · 제출 정보
                                </h2>
                                <span className="text-sm text-[#168E88]">
                                    {labels[detail.verification_status]}
                                </span>
                            </div>
                            <div className="mt-6 grid grid-cols-[minmax(220px,1fr)_minmax(0,1.4fr)] gap-7">
                                <dl className="space-y-5 text-sm">
                                    {[
                                        ["실명", detail.doctor_name],
                                        ["소속 병원", detail.doctor_hospital],
                                        [
                                            "면허번호",
                                            detail.doctor_license_number || "—",
                                        ],
                                        ["이메일", detail.doctor_email],
                                        ["연락처", detail.doctor_phone],
                                        ["제출일", date(detail.submitted_at)],
                                        [
                                            "제출 차수",
                                            `${detail.submission_version}차`,
                                        ],
                                    ].map(([label, value]) => (
                                        <div
                                            key={label}
                                            className="border-b border-[#EDF1F4] pb-4">
                                            <dt className="text-xs text-[#8A9DA9]">
                                                {label}
                                            </dt>
                                            <dd className="mt-2 break-all font-semibold">
                                                {value}
                                            </dd>
                                        </div>
                                    ))}
                                </dl>
                                <div>
                                    <div className="mb-3 flex items-center justify-between">
                                        <h3 className="text-sm font-semibold">
                                            면허증 이미지
                                        </h3>
                                        <button
                                            onClick={() =>
                                                setRefresh((v) => v + 1)
                                            }
                                            className="text-xs text-[#168E88]">
                                            이미지 새로고침
                                        </button>
                                    </div>
                                    <div className="flex min-h-96 items-center justify-center rounded-xl border border-[#E1E9EF] bg-[#F5F8FA] p-3">
                                        {imageUrl && !imageError ? (
                                            <Image
                                                unoptimized
                                                src={imageUrl}
                                                alt="제출된 의료진 면허증"
                                                width={1200}
                                                height={1000}
                                                onError={() =>
                                                    setImageError(
                                                        "이미지 링크가 만료되었거나 이미지를 불러오지 못했습니다. 새로고침해 주세요.",
                                                    )
                                                }
                                                className="max-h-144 w-full object-contain"
                                            />
                                        ) : (
                                            <p className="p-8 text-sm text-[#738A97]">
                                                {imageError ||
                                                    (!detail.has_evidence
                                                        ? "등록된 면허증이 없습니다."
                                                        : "면허증 이미지를 불러오고 있습니다.")}
                                            </p>
                                        )}
                                    </div>
                                    {imageUrl && !imageError && (
                                        <a
                                            href={imageUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="mt-3 inline-block text-xs text-[#168E88]">
                                            원본 크기로 보기 ↗
                                        </a>
                                    )}
                                </div>
                            </div>
                            <LicenseAnalysisPanel
                                analysis={detail.license_analysis}
                            />
                            {detail.verification_status === "PENDING" ? (
                                <div className="mt-7 border-t border-[#E8EEF2] pt-6">
                                    <label className="flex items-center gap-3 text-sm">
                                        <input
                                            type="checkbox"
                                            checked={confirmed}
                                            onChange={(e) =>
                                                setConfirmed(e.target.checked)
                                            }
                                            disabled={busy}
                                            className="size-4 accent-[#168E88]"
                                        />
                                        제출 정보와 면허증의 실명·면허번호를
                                        대조했습니다.
                                    </label>
                                    <label className="mt-5 block text-sm">
                                        반려 사유{" "}
                                        <span className="text-xs text-[#8A9DA9]">
                                            반려 시 필수
                                        </span>
                                        <textarea
                                            value={reason}
                                            onChange={(e) =>
                                                setReason(e.target.value)
                                            }
                                            maxLength={1000}
                                            disabled={busy}
                                            rows={3}
                                            placeholder="보완할 내용을 구체적으로 입력하세요."
                                            className={`${inputClass} mt-2`}
                                        />
                                    </label>
                                    <div className="mt-5 flex justify-end gap-3">
                                        <button
                                            onClick={() => decide("REJECTED")}
                                            disabled={busy || !reason.trim()}
                                            className="rounded-xl border border-red-200 px-5 py-3 text-sm font-semibold text-red-700 disabled:opacity-40">
                                            보완 요청·반려
                                        </button>
                                        <button
                                            onClick={() => decide("APPROVED")}
                                            disabled={
                                                busy ||
                                                !confirmed ||
                                                !imageUrl ||
                                                !!imageError
                                            }
                                            className={buttonClass}>
                                            {busy ? "저장 중…" : "의료진 승인"}
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div className="mt-7 rounded-xl bg-[#F5F8FA] p-5 text-sm">
                                    <p className="font-semibold">
                                        검토 결과 · {date(detail.reviewed_at)}
                                    </p>
                                    {detail.rejection_reason && (
                                        <p className="mt-3 whitespace-pre-wrap">
                                            {detail.rejection_reason}
                                        </p>
                                    )}
                                </div>
                            )}
                            {!!detail.reviews?.length && (
                                <details className="mt-6 text-sm">
                                    <summary className="cursor-pointer font-semibold">
                                        검토 이력 {detail.reviews.length}건
                                    </summary>
                                    <ul className="mt-3 space-y-3">
                                        {detail.reviews.map((r, i) => (
                                            <li
                                                key={i}
                                                className="rounded-lg bg-[#F5F8FA] p-4">
                                                {r.submission_version}차 ·{" "}
                                                {labels[r.decision]} ·{" "}
                                                {r.reviewer} ·{" "}
                                                {date(r.reviewed_at)}
                                                {r.reason && (
                                                    <p className="mt-2 whitespace-pre-wrap text-[#738A97]">
                                                        {r.reason}
                                                    </p>
                                                )}
                                            </li>
                                        ))}
                                    </ul>
                                </details>
                            )}
                        </section>
                    ) : (
                        <section className="rounded-2xl border border-[#E1E9EF] bg-white p-16 text-center text-sm text-[#738A97]">
                            {selectedId
                                ? "신청 정보를 불러오고 있습니다."
                                : "검토할 신청을 선택해 주세요."}
                        </section>
                    )}
                </div>
            </main>
        </>
    );
}
