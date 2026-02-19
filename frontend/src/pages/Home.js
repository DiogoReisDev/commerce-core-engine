import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import api from '@/utils/api';

const Home = () => {
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchFeaturedProducts();
  }, []);

  const fetchFeaturedProducts = async () => {
    try {
      const response = await api.get('/products?limit=8');
      setFeaturedProducts(response.data.products || []);
    } catch (error) {
      console.error('Failed to fetch products:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative h-screen overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: `url('https://images.unsplash.com/photo-1739132268718-53d64165d29a?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2Njd8MHwxfHNlYXJjaHwxfHxzbmVha2Vyc3xlbnwwfHx8fDE3MzkxMzIyNjh8MA&ixlib=rb-4.1.0&q=85')`,
          }}
        >
          <div className="absolute inset-0 bg-gradient-to-b from-[#050505]/70 via-[#050505]/50 to-[#050505]"></div>
        </div>

        <div className="container relative mx-auto flex h-full items-center px-4 md:px-8">
          <div className="max-w-3xl">
            <div className="mb-4 inline-block border border-[#BEF264] px-4 py-2">
              <span className="text-xs font-mono uppercase tracking-widest text-[#BEF264]">New Collection 2026</span>
            </div>
            <h1 className="mb-6 text-6xl font-black uppercase leading-none tracking-tighter text-white md:text-8xl">
              DROP
              <br />
              CULTURE
            </h1>
            <p className="mb-8 max-w-xl text-lg text-neutral-400 md:text-xl">
              Premium sneakers curated for those who live and breathe street culture. Exclusive drops, limited editions.
            </p>
            <div className="flex flex-col space-y-4 sm:flex-row sm:space-x-4 sm:space-y-0">
              <Link to="/shop" data-testid="shop-now-button">
                <Button className="h-12 w-full rounded-none bg-[#BEF264] px-8 font-bold uppercase tracking-wider text-black hover:bg-[#A3D645] sm:w-auto">
                  Shop Now
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
              <Link to="/new-releases" data-testid="new-releases-button">
                <Button
                  variant="outline"
                  className="h-12 w-full rounded-none border-white/20 font-medium uppercase tracking-wider text-white hover:bg-white/10 sm:w-auto"
                >
                  New Releases
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="py-20 md:py-32">
        <div className="container mx-auto px-4 md:px-8">
          <div className="mb-12 flex items-end justify-between">
            <div>
              <h2 className="text-4xl font-bold uppercase tracking-tight text-white md:text-5xl">Featured Drops</h2>
              <p className="mt-2 text-lg text-neutral-400">Handpicked exclusives</p>
            </div>
            <Link to="/shop" className="hidden text-sm font-medium uppercase tracking-wider text-[#BEF264] hover:text-[#A3D645] md:block">
              View All <ArrowRight className="inline h-4 w-4" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="h-96 animate-pulse bg-neutral-900"></div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {featuredProducts.map((product) => (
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

          <div className="mt-8 text-center md:hidden">
            <Link to="/shop">
              <Button className="h-12 w-full rounded-none bg-[#BEF264] px-8 font-bold uppercase tracking-wider text-black hover:bg-[#A3D645] sm:w-auto">
                View All Products
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="border-t border-white/5 bg-[#171717] py-20 md:py-32">
        <div className="container mx-auto px-4 md:px-8">
          <h2 className="mb-12 text-center text-4xl font-bold uppercase tracking-tight text-white md:text-5xl">
            Shop by Brand
          </h2>
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            {['Nike', 'Adidas', 'Jordan'].map((brand) => (
              <Link
                key={brand}
                to={`/shop?brand=${brand}`}
                className="group relative h-64 overflow-hidden border border-white/10 transition-all hover:border-white/30"
                data-testid={`brand-card-${brand.toLowerCase()}`}
              >
                <div className="absolute inset-0 bg-neutral-900 transition-transform group-hover:scale-105"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <h3 className="text-4xl font-black uppercase tracking-tighter text-white">{brand}</h3>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Newsletter */}
      <section className="border-t border-white/5 py-20 md:py-32">
        <div className="container mx-auto px-4 text-center md:px-8">
          <h2 className="mb-4 text-4xl font-bold uppercase tracking-tight text-white md:text-5xl">Stay Updated</h2>
          <p className="mb-8 text-lg text-neutral-400">Get notified about new drops and exclusive offers</p>
          <div className="mx-auto flex max-w-md flex-col space-y-4 sm:flex-row sm:space-x-4 sm:space-y-0">
            <input
              type="email"
              placeholder="Your email"
              className="h-12 flex-1 border border-white/10 bg-neutral-900 px-4 text-white placeholder:text-neutral-600 focus:border-[#BEF264] focus:outline-none focus:ring-1 focus:ring-[#BEF264]"
              data-testid="newsletter-email-input"
            />
            <Button
              className="h-12 rounded-none bg-[#BEF264] px-8 font-bold uppercase tracking-wider text-black hover:bg-[#A3D645]"
              data-testid="newsletter-subscribe-button"
            >
              Subscribe
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
