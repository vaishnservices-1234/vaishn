import Link from 'next/link';
import { Package, ShoppingBag, AlertTriangle, IndianRupee, Plus } from 'lucide-react';
import { requireAdmin } from '@/lib/admin-auth';
import { getAllProductsAdmin } from '@/lib/catalog';
import { formatPrice } from '@/lib/data';
import { DbOrderRow, formatOrderStatus } from '@/lib/orders';
import { getSupabaseAdmin } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  const admin = await requireAdmin();
  const supabase = getSupabaseAdmin();

  const [products, { data: orderRows }] = await Promise.all([
    getAllProductsAdmin(),
    supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(500),
  ]);

  const orders = (orderRows ?? []) as DbOrderRow[];

  const totalProducts = products.length;
  const activeProducts = products.filter((p) => p.isActive).length;
  const lowStockProducts = products.filter((p) => p.stock <= 5);

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

  const ordersToday = orders.filter((o) => new Date(o.created_at).getTime() >= startOfToday).length;
  const monthOrders = orders.filter((o) => new Date(o.created_at).getTime() >= startOfMonth);

  const monthRevenue = monthOrders.reduce((sum, o) => {
    const isPaid = o.payment_status === 'paid';
    const isCodDelivered = o.payment_method === 'cod' && o.status === 'delivered';
    if (isPaid || isCodDelivered) {
      return sum + Number(o.total);
    }
    return sum;
  }, 0);

  const recentOrders = orders.slice(0, 8);

  const stats = [
    { label: 'Total Products', value: String(totalProducts), sub: `${activeProducts} active`, icon: Package },
    { label: 'Low Stock (≤ 5)', value: String(lowStockProducts.length), sub: 'Needs restock', icon: AlertTriangle },
    { label: 'Orders Today / Month', value: `${ordersToday} / ${monthOrders.length}`, sub: 'All statuses', icon: ShoppingBag },
    { label: 'Revenue (This Month)', value: formatPrice(monthRevenue), sub: 'Paid + COD delivered', icon: IndianRupee },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">Overview</p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-burgundy">
            Welcome, {admin.name}
          </h1>
        </div>
        <Link href="/admin/products/new" className="btn-burgundy !py-2.5 !px-5 text-xs font-semibold inline-flex items-center gap-1.5">
          <Plus size={15} /> Add Product
        </Link>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="rounded-2xl border border-gold/25 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-charcoal/60">{s.label}</span>
                <Icon size={18} className="text-gold-dark" />
              </div>
              <p className="mt-2 font-display text-3xl font-bold text-burgundy">{s.value}</p>
              <p className="mt-1 text-xs text-charcoal/55">{s.sub}</p>
            </div>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Recent 8 Orders */}
        <div className="lg:col-span-8 rounded-2xl border border-gold/25 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold text-burgundy">Recent Orders</h2>
            <Link href="/admin/orders" className="text-xs font-semibold text-burgundy hover:underline">
              View all orders →
            </Link>
          </div>
          {recentOrders.length === 0 ? (
            <p className="py-8 text-center text-sm text-charcoal/60">No orders placed yet.</p>
          ) : (
            <>
              {/* Mobile cards */}
              <div className="md:hidden divide-y divide-gold/15">
                {recentOrders.map((o) => (
                  <Link
                    key={o.id}
                    href={`/admin/orders/${o.id}`}
                    className="block py-3 text-xs hover:bg-[#FAF6F0]/50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-burgundy">{o.order_no}</span>
                      <span className="font-bold text-charcoal">{formatPrice(o.total)}</span>
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-2 text-charcoal/65">
                      <span className="truncate">{o.customer_name}</span>
                      <span className="shrink-0 capitalize">
                        {formatOrderStatus(o.status)} · {o.payment_status}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>

              {/* Desktop table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-gold/20 text-charcoal/55 uppercase">
                      <th className="py-2 pr-3">Order</th>
                      <th className="py-2 pr-3">Customer</th>
                      <th className="py-2 pr-3">Total</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2">Payment</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gold/10">
                    {recentOrders.map((o) => (
                      <tr key={o.id} className="hover:bg-[#FAF6F0]/50">
                        <td className="py-2.5 pr-3 font-mono font-semibold text-burgundy">
                          <Link href={`/admin/orders/${o.id}`} className="hover:underline">
                            {o.order_no}
                          </Link>
                        </td>
                        <td className="py-2.5 pr-3">{o.customer_name}</td>
                        <td className="py-2.5 pr-3 font-semibold">{formatPrice(o.total)}</td>
                        <td className="py-2.5 pr-3">{formatOrderStatus(o.status)}</td>
                        <td className="py-2.5 capitalize">{o.payment_status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {/* Low Stock List */}
        <div className="lg:col-span-4 rounded-2xl border border-gold/25 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold text-burgundy">Low Stock</h2>
            <Link href="/admin/products" className="text-xs font-semibold text-burgundy hover:underline">
              Manage →
            </Link>
          </div>
          {lowStockProducts.length === 0 ? (
            <p className="py-8 text-center text-sm text-charcoal/60">All products are well stocked.</p>
          ) : (
            <ul className="divide-y divide-gold/15">
              {lowStockProducts.slice(0, 8).map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-2 py-2.5 text-xs">
                  <Link href={`/admin/products/${p.id}/edit`} className="font-medium text-charcoal hover:text-burgundy line-clamp-1">
                    {p.name}
                  </Link>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      p.stock === 0 ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-900'
                    }`}
                  >
                    {p.stock} left
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
