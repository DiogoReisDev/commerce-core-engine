import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, User, Heart, Menu, X, LogOut, Package, Settings } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { Button } from '@/components/ui/button';

const Header = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, logout, isAdmin } = useAuth();
  const { cartCount } = useCart();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-[#050505]/80 backdrop-blur-md">
      <div className="container mx-auto px-4 md:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2" data-testid="logo-link">
            <span className="text-2xl font-black uppercase tracking-tighter text-[#BEF264]">KICKS</span>
            <span className="text-2xl font-black uppercase tracking-tighter text-white">.BR</span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden items-center space-x-8 md:flex">
            <Link
              to="/shop"
              className="text-sm font-medium uppercase tracking-wider text-neutral-400 hover:text-[#BEF264]"
              data-testid="shop-link"
            >
              Shop
            </Link>
            <Link
              to="/new-releases"
              className="text-sm font-medium uppercase tracking-wider text-neutral-400 hover:text-[#BEF264]"
              data-testid="new-releases-link"
            >
              New Releases
            </Link>
            {isAdmin && (
              <Link
                to="/admin"
                className="text-sm font-medium uppercase tracking-wider text-[#BEF264] hover:text-[#A3D645]"
                data-testid="admin-link"
              >
                Admin
              </Link>
            )}
          </nav>

          {/* Desktop Actions */}
          <div className="hidden items-center space-x-4 md:flex">
            {user ? (
              <>
                <Link to="/wishlist" data-testid="wishlist-link">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="rounded-none text-white hover:bg-white/5 hover:text-[#BEF264]"
                  >
                    <Heart className="h-5 w-5" />
                  </Button>
                </Link>
                <Link to="/cart" className="relative" data-testid="cart-link">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="rounded-none text-white hover:bg-white/5 hover:text-[#BEF264]"
                  >
                    <ShoppingCart className="h-5 w-5" />
                    {cartCount > 0 && (
                      <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#BEF264] text-xs font-bold text-black">
                        {cartCount}
                      </span>
                    )}
                  </Button>
                </Link>
                <div className="group relative">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="rounded-none text-white hover:bg-white/5 hover:text-[#BEF264]"
                    data-testid="user-menu-button"
                  >
                    <User className="h-5 w-5" />
                  </Button>
                  <div className="absolute right-0 top-full mt-2 hidden w-48 border border-white/10 bg-[#171717] group-hover:block">
                    <Link
                      to="/profile"
                      className="flex items-center space-x-2 px-4 py-3 text-sm text-white hover:bg-white/5"
                      data-testid="profile-link"
                    >
                      <User className="h-4 w-4" />
                      <span>Profile</span>
                    </Link>
                    <Link
                      to="/orders"
                      className="flex items-center space-x-2 px-4 py-3 text-sm text-white hover:bg-white/5"
                      data-testid="orders-link"
                    >
                      <Package className="h-4 w-4" />
                      <span>Orders</span>
                    </Link>
                    {isAdmin && (
                      <Link
                        to="/admin"
                        className="flex items-center space-x-2 px-4 py-3 text-sm text-white hover:bg-white/5"
                      >
                        <Settings className="h-4 w-4" />
                        <span>Admin Panel</span>
                      </Link>
                    )}
                    <button
                      onClick={handleLogout}
                      className="flex w-full items-center space-x-2 px-4 py-3 text-sm text-white hover:bg-white/5"
                      data-testid="logout-button"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Logout</span>
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <Link to="/login" data-testid="login-link">
                <Button
                  className="h-10 rounded-none bg-[#BEF264] px-6 font-bold uppercase tracking-wider text-black hover:bg-[#A3D645]"
                >
                  Login
                </Button>
              </Link>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            className="md:hidden"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            data-testid="mobile-menu-button"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="border-t border-white/5 py-4 md:hidden">
            <nav className="flex flex-col space-y-4">
              <Link to="/shop" className="text-sm font-medium uppercase tracking-wider text-neutral-400">
                Shop
              </Link>
              <Link to="/new-releases" className="text-sm font-medium uppercase tracking-wider text-neutral-400">
                New Releases
              </Link>
              {user && (
                <>
                  <Link to="/wishlist" className="text-sm font-medium uppercase tracking-wider text-neutral-400">
                    Wishlist
                  </Link>
                  <Link to="/cart" className="text-sm font-medium uppercase tracking-wider text-neutral-400">
                    Cart ({cartCount})
                  </Link>
                  <Link to="/profile" className="text-sm font-medium uppercase tracking-wider text-neutral-400">
                    Profile
                  </Link>
                  <Link to="/orders" className="text-sm font-medium uppercase tracking-wider text-neutral-400">
                    Orders
                  </Link>
                  {isAdmin && (
                    <Link to="/admin" className="text-sm font-medium uppercase tracking-wider text-[#BEF264]">
                      Admin
                    </Link>
                  )}
                  <button
                    onClick={handleLogout}
                    className="text-left text-sm font-medium uppercase tracking-wider text-neutral-400"
                  >
                    Logout
                  </button>
                </>
              )}
              {!user && (
                <Link to="/login" className="text-sm font-medium uppercase tracking-wider text-[#BEF264]">
                  Login
                </Link>
              )}
            </nav>
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;
