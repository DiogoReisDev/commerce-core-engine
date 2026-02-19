import React from 'react';
import { Link } from 'react-router-dom';
import { Instagram, Twitter, Facebook, Youtube } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="border-t border-white/5 bg-[#171717]">
      <div className="container mx-auto px-4 py-16 md:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          {/* Brand */}
          <div>
            <div className="mb-4 flex items-center space-x-2">
              <span className="text-2xl font-black uppercase tracking-tighter text-[#BEF264]">KICKS</span>
              <span className="text-2xl font-black uppercase tracking-tighter text-white">.BR</span>
            </div>
            <p className="text-sm text-neutral-400">Premium sneakers for the culture.</p>
            <div className="mt-6 flex space-x-4">
              <a href="#" className="text-neutral-400 hover:text-[#BEF264]">
                <Instagram className="h-5 w-5" />
              </a>
              <a href="#" className="text-neutral-400 hover:text-[#BEF264]">
                <Twitter className="h-5 w-5" />
              </a>
              <a href="#" className="text-neutral-400 hover:text-[#BEF264]">
                <Facebook className="h-5 w-5" />
              </a>
              <a href="#" className="text-neutral-400 hover:text-[#BEF264]">
                <Youtube className="h-5 w-5" />
              </a>
            </div>
          </div>

          {/* Shop */}
          <div>
            <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-white">Shop</h3>
            <ul className="space-y-2">
              <li>
                <Link to="/shop" className="text-sm text-neutral-400 hover:text-[#BEF264]">
                  All Products
                </Link>
              </li>
              <li>
                <Link to="/new-releases" className="text-sm text-neutral-400 hover:text-[#BEF264]">
                  New Releases
                </Link>
              </li>
              <li>
                <Link to="/shop?brand=Nike" className="text-sm text-neutral-400 hover:text-[#BEF264]">
                  Nike
                </Link>
              </li>
              <li>
                <Link to="/shop?brand=Adidas" className="text-sm text-neutral-400 hover:text-[#BEF264]">
                  Adidas
                </Link>
              </li>
            </ul>
          </div>

          {/* Support */}
          <div>
            <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-white">Support</h3>
            <ul className="space-y-2">
              <li>
                <a href="#" className="text-sm text-neutral-400 hover:text-[#BEF264]">
                  Contact Us
                </a>
              </li>
              <li>
                <a href="#" className="text-sm text-neutral-400 hover:text-[#BEF264]">
                  Shipping Info
                </a>
              </li>
              <li>
                <a href="#" className="text-sm text-neutral-400 hover:text-[#BEF264]">
                  Returns
                </a>
              </li>
              <li>
                <a href="#" className="text-sm text-neutral-400 hover:text-[#BEF264]">
                  FAQ
                </a>
              </li>
            </ul>
          </div>

          {/* Company */}
          <div>
            <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-white">Company</h3>
            <ul className="space-y-2">
              <li>
                <a href="#" className="text-sm text-neutral-400 hover:text-[#BEF264]">
                  About Us
                </a>
              </li>
              <li>
                <a href="#" className="text-sm text-neutral-400 hover:text-[#BEF264]">
                  Privacy Policy
                </a>
              </li>
              <li>
                <a href="#" className="text-sm text-neutral-400 hover:text-[#BEF264]">
                  Terms of Service
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-white/5 pt-8 text-center">
          <p className="text-xs font-mono uppercase tracking-widest text-neutral-500">
            © 2026 KICKS.BR. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
