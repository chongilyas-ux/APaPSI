// @ts-nocheck -- mengikuti konvensi halaman lain di proyek ini.
import { createFileRoute } from "@tanstack/react-router";
import { protect } from "@/lib/route-helpers";
import { api } from "@/app/api";
import Tugas3Assessment from "@/app/Tugas3Assessment";

export const Route = createFileRoute("/_authenticated/tugas3/$rombel/$npm")({
  head: ({ params }) => ({
    title: `Penilaian Tugas 3 - ${params.npm} - APaPSI`,
  }),
  loader: async ({ params }) => {
    const students = await protect(() => api("/tugas3/students"));
    const student = students.find((s: any) => s.rombel_id === Number(params.rombel.replace("rombel-", "")) && s.npm === params.npm);
    if (!student) throw new Response("Mahasiswa tidak ditemukan.", { status: 404 });
    return { student, students };
  },
  component: () => <Tugas3Assessment />,
  errorComponent: ({ error }) => <div className="p-6 text-red-600">{error?.message ?? "Terjadi kesalahan"}</div>,
});
