import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Filter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import api from '@/utils/api';

const Shop = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    brand: searchParams.get('brand') || '',
    min_price: searchParams.get('min_price') || '',
    max_price: searchParams.get('max_price') || '',
    is_new_release: searchParams.get('is_new_release') === 'true',
  });
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    fetchProducts();
  }, [searchParams]);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.brand) params.append('brand', filters.brand);
      if (filters.min_price) params.append('min_price', filters.min_price);
      if (filters.max_price) params.append('max_price', filters.max_price);
      if (filters.is_new_release) params.append('is_new_release', 'true');

      const response = await api.get(`/products?${params.toString()}`);
      setProducts(response.data.products || []);
    } catch (error) {
      console.error('Failed to fetch products:', error);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    const params = new URLSearchParams();
    if (filters.brand) params.set('brand', filters.brand);
    if (filters.min_price) params.set('min_price', filters.min_price);
    if (filters.max_price) params.set('max_price', filters.max_price);
    if (filters.is_new_release) params.set('is_new_release', 'true');
    setSearchParams(params);
    setShowFilters(false);
  };

  const clearFilters = () => {
    setFilters({ brand: '', min_price: '', max_price: '', is_new_release: false });
    setSearchParams({});
  };

  return (
    <div className="py-8 md:py-16">
      <div className="container mx-auto px-4 md:px-8">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold uppercase tracking-tight text-white md:text-5xl">Shop</h1>
            <p className="mt-2 text-neutral-400">{products.length} products</p>
          </div>
          <Button
            onClick={() => setShowFilters(!showFilters)}
            variant="outline"
            className="rounded-none border-white/20 md:hidden"
            data-testid="toggle-filters-button"
          >
            <Filter className="mr-2 h-4 w-4" />
            Filters
          </Button>
        </div>

        <div className="flex gap-8">
          {/* Filters Sidebar */}
          <aside
            className={`${
              showFilters ? 'block' : 'hidden'
            } w-full space-y-6 border border-white/10 bg-[#171717] p-6 md:block md:w-64`}
          >
            <div>
              <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-white">Filters</h3>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-white">Brand</label>
              <select
                value={filters.brand}
                onChange={(e) => setFilters({ ...filters, brand: e.target.value })}
                className="h-12 w-full border border-white/10 bg-neutral-900 px-4 text-white focus:border-[#BEF264] focus:outline-none"
                data-testid="brand-filter"
              >
                <option value="">All Brands</option>
                <option value="Nike">Nike</option>
                <option value="Adidas">Adidas</option>
                <option value="Jordan">Jordan</option>
                <option value="New Balance">New Balance</option>
                <option value="Puma">Puma</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-white">Price Range</label>
              <div className="space-y-2">
                <input
                  type="number"
                  placeholder="Min"
                  value={filters.min_price}
                  onChange={(e) => setFilters({ ...filters, min_price: e.target.value })}
                  className="h-12 w-full border border-white/10 bg-neutral-900 px-4 text-white placeholder:text-neutral-600 focus:border-[#BEF264] focus:outline-none"
                  data-testid="min-price-filter"
                />
                <input
                  type="number"
                  placeholder="Max"
                  value={filters.max_price}
                  onChange={(e) => setFilters({ ...filters, max_price: e.target.value })}
                  className="h-12 w-full border border-white/10 bg-neutral-900 px-4 text-white placeholder:text-neutral-600 focus:border-[#BEF264] focus:outline-none"
                  data-testid="max-price-filter"
                />
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="new-release"
                checked={filters.is_new_release}
                onChange={(e) => setFilters({ ...filters, is_new_release: e.target.checked })}
                className="h-4 w-4"
                data-testid="new-release-filter"
              />
              <label htmlFor="new-release" className="text-sm text-white">
                New Releases Only
              </label>
            </div>

            <div className="space-y-2">
              <Button
                onClick={applyFilters}
                className="h-12 w-full rounded-none bg-[#BEF264] font-bold uppercase text-black hover:bg-[#A3D645]"
                data-testid="apply-filters-button"
              >
                Apply Filters
              </Button>
              <Button
                onClick={clearFilters}
                variant="outline"
                className="h-12 w-full rounded-none border-white/20"
                data-testid="clear-filters-button"
              >
                Clear All
              </Button>
            </div>
          </aside>

          {/* Products Grid */}
          <div className="flex-1">
            {loading ? (
              <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
                {[...Array(9)].map((_, i) => (
                  <div key={i} className="h-96 animate-pulse bg-neutral-900"></div>
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="flex h-64 items-center justify-center text-neutral-400">
                <p>No products found</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
                {products.map((product) => (
                  <Link
                    key={product.id}
                    to={`/product/${product.id}`}
                    className="group relative overflow-hidden border border-white/5 bg-neutral-900/50 transition-all hover:border-white/20"
                    data-testid={`product-card-${product.id}`}
                  >
                    {product.is_new_release && (
                      <div className="absolute left-4 top-4 z-10 border border-[#BEF264] bg-[#050505]/90 px-3 py-1">
                        <span className="text-xs font-mono uppercase tracking-widest text-[#BEF264]">New</span>
                      </div>
                    )}

                    <div className="aspect-square overflow-hidden">
                      <img
                        src={product.images?.[0] || 'https://via.placeholder.com/400'}
                        alt={product.name}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        loading="lazy"
                      />
                    </div>

                    <div className="p-6">
                      <div className="mb-2">
                        <p className="text-xs font-mono uppercase tracking-widest text-neutral-500">{product.brand}</p>
                      </div>
                      <h3 className="mb-3 text-lg font-bold text-white">{product.name}</h3>
                      <div className="flex items-center justify-between">
                        <p className="text-xl font-bold text-[#BEF264]">R$ {product.base_price?.toFixed(2)}</p>
                        {product.variants?.length > 0 && (
                          <p className="text-sm text-neutral-400">{product.variants.length} variants</p>
                        )}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Shop;
