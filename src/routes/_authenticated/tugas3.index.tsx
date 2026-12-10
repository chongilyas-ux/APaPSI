// @ts-nocheck -- mengikuti konvensi halaman lain di proyek ini.
import { createFileRoute } from "@tanstack/react-router";
import { protect } from "@/lib/route-helpers";
import { api } from "@/app/api";
import Tugas3Students from "@/app/Tugas3Students";

export const Route = createFileRoute("/_authenticated/tugas3/")({
  head: () => ({
    title: "Penilaian Tugas 3 - APaPSI",
  }),
  loader: () => protect(() => api("/tugas3/students")),
  component: () => <Tugas3Students />,
  errorComponent: ({ error }) => <div className="p-6 text-red-600">{error?.message ?? "Terjadi kesalahan"}</div>,
});
