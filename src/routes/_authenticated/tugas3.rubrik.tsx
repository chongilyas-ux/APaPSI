// @ts-nocheck -- mengikuti konvensi halaman lain di proyek ini.
import { createFileRoute } from "@tanstack/react-router";
import { protect } from "@/lib/route-helpers";
import { api } from "@/app/api";
import Tugas3Rubrik from "@/app/Tugas3Rubrik";

export const Route = createFileRoute("/_authenticated/tugas3/rubrik")({
  head: () => ({
    title: "Rubrik Penilaian Tugas 3 - APaPSI",
  }),
  loader: () => protect(() => api("/tugas3/rubrik")),
  component: () => <Tugas3Rubrik />,
  errorComponent: ({ error }) => <div className="p-6 text-red-600">{error?.message ?? "Terjadi kesalahan"}</div>,
});
