import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '@/utils/api';
import { useAuth } from './AuthContext';

const CartContext = createContext();

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within CartProvider');
  }
  return context;
};

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      fetchCart();
    } else {
      // Load from localStorage for guests
      const localCart = localStorage.getItem('cart');
      if (localCart) {
        setCartItems(JSON.parse(localCart));
      }
    }
  }, [user]);

  const fetchCart = async () => {
    if (!user) return;
    try {
      setLoading(true);
      const response = await api.get('/cart');
      setCartItems(response.data);
    } catch (error) {
      console.error('Failed to fetch cart:', error);
    } finally {
      setLoading(false);
    }
  };

  const addToCart = async (productId, variantId, quantity = 1) => {
    if (!user) {
      // Guest cart - localStorage
      const localCart = JSON.parse(localStorage.getItem('cart') || '[]');
      const existingIndex = localCart.findIndex(
        (item) => item.product_id === productId && item.variant_id === variantId
      );

      if (existingIndex >= 0) {
        localCart[existingIndex].quantity += quantity;
      } else {
        localCart.push({ product_id: productId, variant_id: variantId, quantity });
      }

      localStorage.setItem('cart', JSON.stringify(localCart));
      setCartItems(localCart);
      return;
    }

    try {
      await api.post('/cart', {
        product_id: productId,
        variant_id: variantId,
        quantity,
      });
      await fetchCart();
    } catch (error) {
      console.error('Failed to add to cart:', error);
      throw error;
    }
  };

  const updateCartItem = async (cartItemId, quantity) => {
    if (!user) return;
    try {
      await api.put(`/cart/${cartItemId}?quantity=${quantity}`);
      await fetchCart();
    } catch (error) {
      console.error('Failed to update cart:', error);
    }
  };

  const removeFromCart = async (cartItemId) => {
    if (!user) {
      const localCart = cartItems.filter((item) => item.id !== cartItemId);
      localStorage.setItem('cart', JSON.stringify(localCart));
      setCartItems(localCart);
      return;
    }

    try {
      await api.delete(`/cart/${cartItemId}`);
      await fetchCart();
    } catch (error) {
      console.error('Failed to remove from cart:', error);
    }
  };

  const clearCart = () => {
    setCartItems([]);
    localStorage.removeItem('cart');
  };

  const cartCount = cartItems.reduce((sum, item) => sum + (item.quantity || 0), 0);
  const cartTotal = cartItems.reduce((sum, item) => {
    const price = item.product?.base_price || 0;
    const modifier = item.variant?.price_modifier || 0;
    return sum + (price + modifier) * item.quantity;
  }, 0);

  return (
    <CartContext.Provider
      value={{
        cartItems,
        cartCount,
        cartTotal,
        loading,
        addToCart,
        updateCartItem,
        removeFromCart,
        clearCart,
        fetchCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};
