import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { NavMenuItem } from '../types';
import { DEFAULT_NAV_ITEMS, DEFAULT_SITE_SETTINGS } from '../data';

interface NavbarProps {
  navItems?: NavMenuItem[];
  brandLogoText?: string;
  embedded?: boolean;
}

const Navbar: React.FC<NavbarProps> = ({
  navItems = DEFAULT_NAV_ITEMS,
  brandLogoText = DEFAULT_SITE_SETTINGS.brandLogoText,
  embedded = false
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();

  const visibleLinks = [...navItems]
    .filter((item) => item.visible !== false)
    .sort((a, b) => a.order - b.order);

  const isActive = (path: string) => location.pathname === path;
  const isExternal = (path: string) => /^https?:\/\//i.test(path);

  return (
    <nav className={`${embedded ? 'sticky' : 'fixed'} top-0 w-full z-50 bg-black/80 backdrop-blur-lg border-b border-white/5`}>
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex justify-between h-20">
          <div className="flex items-center">
            <Link to="/" className="text-xl font-serif font-bold tracking-widest text-white uppercase">
              {brandLogoText}<span className="text-yellow-500">.</span>
            </Link>
          </div>

          <div className="hidden md:flex items-center space-x-8">
            {visibleLinks.map((link) =>
              isExternal(link.path) ? (
                <a
                  key={link.id}
                  href={link.path}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[10px] uppercase tracking-[0.3em] transition-all duration-300 text-neutral-500 hover:text-white"
                >
                  {link.name}
                </a>
              ) : (
                <Link
                  key={link.id}
                  to={link.path}
                  className={`text-[10px] uppercase tracking-[0.3em] transition-all duration-300 ${
                    isActive(link.path) ? 'text-yellow-500 font-bold' : 'text-neutral-500 hover:text-white'
                  }`}
                >
                  {link.name}
                </Link>
              )
            )}
          </div>

          <div className="md:hidden flex items-center">
            <button onClick={() => setIsOpen(!isOpen)} className="text-neutral-400" aria-label="메뉴 열기">
              <i className={`fas ${isOpen ? 'fa-times' : 'fa-bars'}`}></i>
            </button>
          </div>
        </div>
      </div>

      {isOpen && (
        <div className="md:hidden bg-black border-b border-white/5 py-4 flex flex-col items-center space-y-4 animate-fade-in-down">
          {visibleLinks.map((link) =>
            isExternal(link.path) ? (
              <a
                key={link.id}
                href={link.path}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setIsOpen(false)}
                className="text-[10px] uppercase tracking-widest text-neutral-500"
              >
                {link.name}
              </a>
            ) : (
              <Link
                key={link.id}
                to={link.path}
                onClick={() => setIsOpen(false)}
                className={`text-[10px] uppercase tracking-widest ${isActive(link.path) ? 'text-yellow-500' : 'text-neutral-500'}`}
              >
                {link.name}
              </Link>
            )
          )}
        </div>
      )}
    </nav>
  );
};

export default Navbar;