import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Star, Heart, ShoppingCart, Plus, Minus, Package, Truck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import api from '@/utils/api';
import { toast } from 'sonner';

const ProductDetail = () => {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const { addToCart } = useCart();
  const { user } = useAuth();

  useEffect(() => {
    fetchProduct();
  }, [id]);

  const fetchProduct = async () => {
    try {
      const response = await api.get(`/products/${id}`);
      setProduct(response.data);
      if (response.data.variants?.length > 0) {
        setSelectedVariant(response.data.variants[0]);
      }
    } catch (error) {
      console.error('Failed to fetch product:', error);
      toast.error('Failed to load product');
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = async () => {
    if (!selectedVariant) {
      toast.error('Please select a variant');
      return;
    }

    try {
      await addToCart(product.id, selectedVariant.id, quantity);
      toast.success('Added to cart!');
    } catch (error) {
      toast.error('Failed to add to cart');
    }
  };

  const handleAddToWishlist = async () => {
    if (!user) {
      toast.error('Please login to add to wishlist');
      return;
    }

    try {
      await api.post(`/wishlist/${product.id}`);
      toast.success('Added to wishlist!');
    } catch (error) {
      toast.error('Failed to add to wishlist');
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-white/10 border-t-[#BEF264]"></div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-xl text-neutral-400">Product not found</p>
      </div>
    );
  }

  const currentPrice = product.base_price + (selectedVariant?.price_modifier || 0);

  return (
    <div className="py-8 md:py-16">
      <div className="container mx-auto px-4 md:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          {/* Image Gallery */}
          <div className="space-y-4">
            <div className="aspect-square overflow-hidden border border-white/10 bg-neutral-900">
              <img
                src={product.images?.[selectedImage] || 'https://via.placeholder.com/800'}
                alt={product.name}
                className="h-full w-full object-cover"
                data-testid="product-main-image"
              />
            </div>
            {product.images && product.images.length > 1 && (
              <div className="grid grid-cols-4 gap-4">
                {product.images.map((image, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedImage(index)}
                    className={`aspect-square overflow-hidden border ${
                      selectedImage === index ? 'border-[#BEF264]' : 'border-white/10'
                    } bg-neutral-900 transition-all hover:border-white/30`}
                    data-testid={`product-thumbnail-${index}`}
                  >
                    <img src={image} alt={`${product.name} ${index + 1}`} className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="space-y-6">
            <div>
              <p className="text-xs font-mono uppercase tracking-widest text-neutral-500">{product.brand}</p>
              <h1 className="mt-2 text-3xl font-bold uppercase tracking-tight text-white md:text-4xl" data-testid="product-name">
                {product.name}
              </h1>
              {product.is_new_release && (
                <div className="mt-3 inline-block border border-[#BEF264] px-3 py-1">
                  <span className="text-xs font-mono uppercase tracking-widest text-[#BEF264]">New Release</span>
                </div>
              )}
            </div>

            <div className="flex items-baseline space-x-2">
              <p className="text-4xl font-black text-[#BEF264]" data-testid="product-price">
                R$ {currentPrice.toFixed(2)}
              </p>
              {selectedVariant && selectedVariant.stock < 10 && selectedVariant.stock > 0 && (
                <span className="text-sm text-orange-500">Only {selectedVariant.stock} left!</span>
              )}
            </div>

            <p className="text-base leading-relaxed text-neutral-400">{product.description}</p>

            {/* Size Selection */}
            {product.variants && product.variants.length > 0 && (
              <div>
                <label className="mb-3 block text-sm font-medium uppercase tracking-wider text-white">Size</label>
                <div className="grid grid-cols-5 gap-2">
                  {[...new Set(product.variants.map((v) => v.size))].map((size) => {
                    const sizeVariants = product.variants.filter((v) => v.size === size);
                    const hasStock = sizeVariants.some((v) => v.stock > 0);
                    const isSelected = selectedVariant?.size === size;

                    return (
                      <button
                        key={size}
                        disabled={!hasStock}
                        onClick={() => setSelectedVariant(sizeVariants[0])}
                        className={`h-12 border font-medium transition-all ${
                          isSelected
                            ? 'border-[#BEF264] bg-[#BEF264] text-black'
                            : hasStock
                            ? 'border-white/20 text-white hover:border-white/40'
                            : 'border-white/10 text-neutral-600 line-through'
                        } disabled:cursor-not-allowed`}
                        data-testid={`size-button-${size}`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Color Selection */}
            {selectedVariant && (
              <div>
                <label className="mb-3 block text-sm font-medium uppercase tracking-wider text-white">Color</label>
                <div className="flex space-x-2">
                  {product.variants
                    .filter((v) => v.size === selectedVariant.size)
                    .map((variant) => (
                      <button
                        key={variant.id}
                        onClick={() => setSelectedVariant(variant)}
                        disabled={variant.stock === 0}
                        className={`h-12 border px-4 font-medium transition-all ${
                          selectedVariant.id === variant.id
                            ? 'border-[#BEF264] bg-[#BEF264] text-black'
                            : variant.stock > 0
                            ? 'border-white/20 text-white hover:border-white/40'
                            : 'border-white/10 text-neutral-600 line-through'
                        } disabled:cursor-not-allowed`}
                        data-testid={`color-button-${variant.color}`}
                      >
                        {variant.color}
                      </button>
                    ))}
                </div>
              </div>
            )}

            {/* Quantity */}
            <div>
              <label className="mb-3 block text-sm font-medium uppercase tracking-wider text-white">Quantity</label>
              <div className="flex items-center space-x-4">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="flex h-12 w-12 items-center justify-center border border-white/20 text-white hover:border-white/40 hover:bg-white/5"
                  data-testid="decrease-quantity"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="text-xl font-bold text-white" data-testid="quantity-display">
                  {quantity}
                </span>
                <button
                  onClick={() => setQuantity(Math.min(selectedVariant?.stock || 1, quantity + 1))}
                  className="flex h-12 w-12 items-center justify-center border border-white/20 text-white hover:border-white/40 hover:bg-white/5"
                  data-testid="increase-quantity"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Actions */}
            <div className="flex space-x-4">
              <Button
                onClick={handleAddToCart}
                disabled={!selectedVariant || selectedVariant.stock === 0}
                className="h-14 flex-1 rounded-none bg-[#BEF264] font-bold uppercase tracking-wider text-black hover:bg-[#A3D645] disabled:opacity-50"
                data-testid="add-to-cart-button"
              >
                <ShoppingCart className="mr-2 h-5 w-5" />
                {selectedVariant?.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
              </Button>
              <Button
                onClick={handleAddToWishlist}
                variant="outline"
                className="h-14 w-14 rounded-none border-white/20 hover:border-[#BEF264] hover:bg-white/5"
                data-testid="add-to-wishlist-button"
              >
                <Heart className="h-5 w-5" />
              </Button>
            </div>

            {/* Shipping Info */}
            <div className="space-y-3 border-t border-white/10 pt-6">
              <div className="flex items-start space-x-3">
                <Truck className="mt-1 h-5 w-5 text-[#BEF264]" />
                <div>
                  <p className="font-medium text-white">Free Shipping</p>
                  <p className="text-sm text-neutral-400">On orders over R$ 200</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <Package className="mt-1 h-5 w-5 text-[#BEF264]" />
                <div>
                  <p className="font-medium text-white">Fast Delivery</p>
                  <p className="text-sm text-neutral-400">2-5 business days</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Reviews Section */}
        {product.reviews && product.reviews.length > 0 && (
          <div className="mt-16 border-t border-white/10 pt-16">
            <h2 className="mb-8 text-2xl font-bold uppercase tracking-tight text-white">Customer Reviews</h2>
            <div className="space-y-6">
              {product.reviews.map((review) => (
                <div key={review.id} className="border border-white/10 bg-[#171717] p-6">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="font-medium text-white">{review.user_name}</p>
                    <div className="flex">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`h-4 w-4 ${
                            i < review.rating ? 'fill-[#BEF264] text-[#BEF264]' : 'text-neutral-600'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="text-neutral-400">{review.comment}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProductDetail;
