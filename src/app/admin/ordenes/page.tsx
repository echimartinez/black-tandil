"use client";

import { useEffect, useState } from "react";
import { formatAddress } from "@/lib/shipping";

// 249 412-3456 / 0249 15 412-3456 / +54 9 249... -> wa.me/5492494123456
function waLink(phone: string) {
  let d = phone.replace(/\D/g, "");
  if (d.startsWith("54")) d = d.slice(2);
  d = d.replace(/^0/, "").replace(/^9/, "");
  if (d.length === 12) d = d.replace(/^(\d{2,4})15/, "$1"); // saca el 15 del celular
  return `https://wa.me/549${d}`;
}

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  approved: { label: "Pagado", color: "bg-green-50 text-green-700" },
  pending:  { label: "Pendiente", color: "bg-yellow-50 text-yellow-700" },
  rejected: { label: "Rechazado", color: "bg-red-50 text-red-700" },
};

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    fetch("/api/admin/orders")
      .then(r => r.json())
      .then(data => { setOrders(Array.isArray(data) ? data : []); setLoading(false); });
  }, []);

  const updateStatus = async (id: string, status: string) => {
    setUpdatingId(id);
    const res = await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    const updated = await res.json();
    setOrders(prev => prev.map(o => o._id === id ? updated : o));
    setUpdatingId(null);
  };

  const filtered = orders.filter(o => {
    const matchSearch = search === "" ||
      o.title?.toLowerCase().includes(search.toLowerCase()) ||
      o.external_reference?.toLowerCase().includes(search.toLowerCase()) ||
      o.userId?.email?.toLowerCase().includes(search.toLowerCase()) ||
      o.customer?.email?.toLowerCase().includes(search.toLowerCase()) ||
      o.customer?.name?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "all" || o.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-bebas text-4xl tracking-tight text-[#1C1916]">ÓRDENES</h1>
        <p className="font-dm text-sm text-muted mt-0.5">{orders.length} órdenes en total</p>
      </div>

      {/* Filtros */}
      <div className="flex gap-3 flex-wrap">
        <input
          type="text"
          placeholder="Buscar por producto, referencia o email..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="flex-1 min-w-[200px] border border-[#E3DCD1] bg-white px-4 py-2.5 font-dm text-sm text-[#1C1916] placeholder-[#CCC] focus:outline-none focus:border-[#1C1916] rounded-sm"
        />
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className="border border-[#E3DCD1] bg-white px-4 py-2.5 font-dm text-sm text-[#1C1916] focus:outline-none focus:border-[#1C1916] rounded-sm"
        >
          <option value="all">Todos los estados</option>
          <option value="approved">Pagados</option>
          <option value="pending">Pendientes</option>
          <option value="rejected">Rechazados</option>
        </select>
      </div>

      {/* Tabla */}
      <div className="bg-white border border-[#E3DCD1] rounded-sm overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16">
            <div className="w-6 h-6 border-2 border-[#1C1916] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <p className="font-dm text-sm text-muted text-center py-16">Sin órdenes</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#E3DCD1] bg-[#EFEAE2]">
                  {["Referencia", "Producto", "Cliente", "Entrega", "Monto", "Estado", "Fecha", "Acción"].map(h => (
                    <th key={h} className="px-4 py-3 text-left font-dm text-xs text-muted uppercase tracking-wider font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((order, i) => (
                  <tr key={order._id}
                    className={`border-b border-[#ECE6DD] last:border-0 hover:bg-[#F8F5F0] transition-colors ${i % 2 === 0 ? "" : "bg-[#FAF7F2]"}`}>
                    <td className="px-4 py-3 font-dm text-xs text-muted">
                      #{order.external_reference?.slice(-8)}
                    </td>
                    <td className="px-4 py-3 font-dm text-sm text-[#1C1916] max-w-[200px]">
                      <p className="truncate">{order.title}</p>
                    </td>
                    <td className="px-4 py-3 font-dm text-xs text-muted">
                      {order.customer?.name && <p className="text-[#1C1916] font-semibold">{order.customer.name}</p>}
                      <p>{order.customer?.email ?? order.userId?.email ?? "—"}</p>
                      {order.customer?.phone && (
                        <a href={waLink(order.customer.phone)}
                          target="_blank" rel="noopener noreferrer" className="underline">{order.customer.phone}</a>
                      )}
                    </td>
                    <td className="px-4 py-3 font-dm text-xs text-muted max-w-[220px]">
                      {order.shipping?.method ? (
                        <>
                          <p className="text-[#1C1916] font-semibold">
                            {order.shipping.label}{order.shippingCost ? ` · $${order.shippingCost.toLocaleString("es-AR")}` : ""}
                          </p>
                          {order.shipping.method === "envio" && (
                            <p>{formatAddress(order.shipping)}</p>
                          )}
                          {order.shipping.notes && <p className="italic">{order.shipping.notes}</p>}
                        </>
                      ) : "—"}
                    </td>
                    <td className="px-4 py-3 font-dm text-sm font-bold text-[#1C1916]">
                      ${order.amount?.toLocaleString("es-AR")}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`font-dm text-[10px] font-bold uppercase px-2 py-1 rounded-full ${
                        STATUS_LABELS[order.status]?.color ?? "bg-gray-100 text-gray-600"
                      }`}>
                        {STATUS_LABELS[order.status]?.label ?? order.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-dm text-xs text-muted">
                      {new Date(order.createdAt).toLocaleDateString("es-AR")}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={order.status}
                        disabled={updatingId === order._id}
                        onChange={e => updateStatus(order._id, e.target.value)}
                        className="border border-[#E3DCD1] bg-white px-2 py-1.5 font-dm text-xs text-[#1C1916] focus:outline-none focus:border-[#1C1916] rounded-sm disabled:opacity-50"
                      >
                        <option value="pending">Pendiente</option>
                        <option value="approved">Pagado</option>
                        <option value="rejected">Rechazado</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
