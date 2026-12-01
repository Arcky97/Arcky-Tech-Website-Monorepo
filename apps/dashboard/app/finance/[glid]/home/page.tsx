"use client";

import { useParams } from "next/navigation";

export default function FinanceHome() {
  const { glid } = useParams<{ glid: string }>();

  return (
    <section className="p-6 text-white">
      <h1 className="text-3xl font-semibold">Finance Home</h1>
      <p className="text-white">Welcome User {glid}</p>
    </section>
  )
}