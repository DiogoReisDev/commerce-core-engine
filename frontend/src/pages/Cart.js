import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Plus, Minus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';

const Cart = () => {
  const { cartItems, cartTotal, updateCartItem, removeFromCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleCheckout = () => {
    if (!user) {
      navigate('/login');
      return;
    }
    navigate('/checkout');
  };

  if (cartItems.length === 0) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <h2 className="mb-4 text-3xl font-bold text-white">Your cart is empty</h2>
          <p className="mb-8 text-neutral-400">Start shopping to add items to your cart</p>
          <Link to="/shop">
            <Button className="h-12 rounded-none bg-[#BEF264] px-8 font-bold uppercase tracking-wider text-black hover:bg-[#A3D645]">
              Shop Now
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="py-8 md:py-16">
      <div className="container mx-auto px-4 md:px-8">
        <h1 className="mb-8 text-4xl font-bold uppercase tracking-tight text-white">Shopping Cart</h1>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          {/* Cart Items */}
          <div className="space-y-4 lg:col-span-2">
            {cartItems.map((item) => {
              const product = item.product;
              const variant = item.variant;
              if (!product || !variant) return null;

              const price = product.base_price + (variant.price_modifier || 0);

              return (
                <div
                  key={item.id}
                  className="flex gap-4 border border-white/10 bg-[#171717] p-4"
                  data-testid={`cart-item-${item.id}`}
                >
                  <Link to={`/product/${product.id}`} className="h-24 w-24 flex-shrink-0 overflow-hidden">
                    <img
                      src={product.images?.[0] || 'https://via.placeholder.com/96'}
                      alt={product.name}
                      className="h-full w-full object-cover"
                    />
                  </Link>

                  <div className="flex flex-1 flex-col justify-between">
                    <div>
                      <Link to={`/product/${product.id}`} className="font-medium text-white hover:text-[#BEF264]">
                        {product.name}
                      </Link>
                      <p className="mt-1 text-sm text-neutral-400">
                        {variant.size} / {variant.color}
                      </p>
                      <p className="mt-1 text-lg font-bold text-[#BEF264]">R$ {price.toFixed(2)}</p>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => updateCartItem(item.id, Math.max(1, item.quantity - 1))}
                          className="flex h-8 w-8 items-center justify-center border border-white/20 text-white hover:bg-white/5"
                          data-testid={`decrease-quantity-${item.id}`}
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-8 text-center font-medium text-white" data-testid={`quantity-${item.id}`}>
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateCartItem(item.id, item.quantity + 1)}
                          className="flex h-8 w-8 items-center justify-center border border-white/20 text-white hover:bg-white/5"
                          data-testid={`increase-quantity-${item.id}`}
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>

                      <button
                        onClick={() => removeFromCart(item.id)}
                        className="text-neutral-400 hover:text-red-500"
                        data-testid={`remove-item-${item.id}`}
                      >
                        <Trash2 className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Order Summary */}
          <div className="h-fit border border-white/10 bg-[#171717] p-6">
            <h2 className="mb-6 text-xl font-bold uppercase tracking-tight text-white">Order Summary</h2>

            <div className="space-y-3 border-b border-white/10 pb-4">
              <div className="flex justify-between text-neutral-400">
                <span>Subtotal</span>
                <span>R$ {cartTotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-neutral-400">
                <span>Shipping</span>
                <span>Calculated at checkout</span>
              </div>
            </div>

            <div className="mt-4 flex justify-between text-xl font-bold text-white">
              <span>Total</span>
              <span className="text-[#BEF264]" data-testid="cart-total">
                R$ {cartTotal.toFixed(2)}
              </span>
            </div>

            <Button
              onClick={handleCheckout}
              className="mt-6 h-14 w-full rounded-none bg-[#BEF264] font-bold uppercase tracking-wider text-black hover:bg-[#A3D645]"
              data-testid="checkout-button"
            >
              Proceed to Checkout
            </Button>

            <Link to="/shop" className="mt-4 block text-center text-sm text-neutral-400 hover:text-[#BEF264]">
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Cart;
