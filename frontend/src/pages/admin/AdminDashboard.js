import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, Package, ShoppingCart, Users, TrendingUp, AlertCircle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import api from '@/utils/api';

const AdminDashboard = () => {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const response = await api.get('/admin/dashboard');
      setDashboard(response.data);
    } catch (error) {
      console.error('Failed to fetch dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-white/10 border-t-[#BEF264]"></div>
      </div>
    );
  }

  const monthlyData = dashboard?.monthly_revenue
    ? Object.entries(dashboard.monthly_revenue).map(([month, revenue]) => ({
        month,
        revenue,
      }))
    : [];

  return (
    <div className="py-8 md:py-16">
      <div className="container mx-auto px-4 md:px-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold uppercase tracking-tight text-white">Admin Dashboard</h1>
          <p className="mt-2 text-neutral-400">Overview of your store performance</p>
        </div>

        {/* Stats Grid */}
        <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          <div className="border border-white/10 bg-[#171717] p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-mono uppercase tracking-widest text-neutral-500">Total Revenue</p>
                <p className="mt-2 text-3xl font-black text-[#BEF264]">
                  R$ {dashboard?.total_revenue?.toFixed(2) || '0.00'}
                </p>
              </div>
              <TrendingUp className="h-10 w-10 text-[#BEF264]" />
            </div>
          </div>

          <div className="border border-white/10 bg-[#171717] p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-mono uppercase tracking-widest text-neutral-500">Avg Order Value</p>
                <p className="mt-2 text-3xl font-black text-white">R$ {dashboard?.avg_order_value?.toFixed(2) || '0.00'}</p>
              </div>
              <ShoppingCart className="h-10 w-10 text-neutral-400" />
            </div>
          </div>

          <div className="border border-white/10 bg-[#171717] p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-mono uppercase tracking-widest text-neutral-500">Total Orders</p>
                <p className="mt-2 text-3xl font-black text-white">{dashboard?.total_orders || 0}</p>
              </div>
              <Package className="h-10 w-10 text-neutral-400" />
            </div>
          </div>

          <div className="border border-white/10 bg-[#171717] p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-mono uppercase tracking-widest text-neutral-500">Low Stock Items</p>
                <p className="mt-2 text-3xl font-black text-orange-500">{dashboard?.low_stock?.length || 0}</p>
              </div>
              <AlertCircle className="h-10 w-10 text-orange-500" />
            </div>
          </div>
        </div>

        {/* Revenue Chart */}
        {monthlyData.length > 0 && (
          <div className="mb-8 border border-white/10 bg-[#171717] p-6">
            <h2 className="mb-6 text-xl font-bold uppercase tracking-tight text-white">Monthly Revenue</h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#262626" />
                <XAxis dataKey="month" stroke="#A3A3A3" />
                <YAxis stroke="#A3A3A3" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#171717', border: '1px solid #262626' }}
                  labelStyle={{ color: '#fff' }}
                />
                <Bar dataKey="revenue" fill="#BEF264" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          {/* Orders by Status */}
          <div className="border border-white/10 bg-[#171717] p-6">
            <h2 className="mb-6 text-xl font-bold uppercase tracking-tight text-white">Orders by Status</h2>
            <div className="space-y-3">
              {dashboard?.orders_by_status &&
                Object.entries(dashboard.orders_by_status).map(([status, count]) => (
                  <div key={status} className="flex items-center justify-between">
                    <span className="capitalize text-neutral-400">{status}</span>
                    <span className="font-bold text-white">{count}</span>
                  </div>
                ))}
            </div>
          </div>

          {/* Low Stock Alerts */}
          <div className="border border-white/10 bg-[#171717] p-6">
            <h2 className="mb-6 text-xl font-bold uppercase tracking-tight text-white">Low Stock Alerts</h2>
            {dashboard?.low_stock && dashboard.low_stock.length > 0 ? (
              <div className="space-y-3">
                {dashboard.low_stock.slice(0, 5).map((item, index) => (
                  <div key={index} className="flex items-center justify-between text-sm">
                    <span className="text-neutral-400">
                      {item.product_name} ({item.variant})
                    </span>
                    <span className="font-bold text-orange-500">{item.stock} left</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-neutral-400">No low stock items</p>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-4">
          <Link
            to="/admin/products"
            className="border border-white/10 bg-[#171717] p-6 text-center transition-all hover:border-[#BEF264] hover:bg-neutral-800"
          >
            <Package className="mx-auto mb-3 h-8 w-8 text-[#BEF264]" />
            <p className="font-medium uppercase text-white">Manage Products</p>
          </Link>
          <Link
            to="/admin/orders"
            className="border border-white/10 bg-[#171717] p-6 text-center transition-all hover:border-[#BEF264] hover:bg-neutral-800"
          >
            <ShoppingCart className="mx-auto mb-3 h-8 w-8 text-[#BEF264]" />
            <p className="font-medium uppercase text-white">View Orders</p>
          </Link>
          <Link
            to="/admin/categories"
            className="border border-white/10 bg-[#171717] p-6 text-center transition-all hover:border-[#BEF264] hover:bg-neutral-800"
          >
            <BarChart3 className="mx-auto mb-3 h-8 w-8 text-[#BEF264]" />
            <p className="font-medium uppercase text-white">Categories</p>
          </Link>
          <Link
            to="/admin/settings"
            className="border border-white/10 bg-[#171717] p-6 text-center transition-all hover:border-[#BEF264] hover:bg-neutral-800"
          >
            <Users className="mx-auto mb-3 h-8 w-8 text-[#BEF264]" />
            <p className="font-medium uppercase text-white">Settings</p>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
