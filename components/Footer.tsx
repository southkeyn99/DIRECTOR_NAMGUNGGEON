import React from 'react';
import { Link } from 'react-router-dom';
import { DirectorInfo, FooterConfig } from '../types';
import { DIRECTOR_INFO, DEFAULT_FOOTER } from '../data';

interface FooterProps {
  director?: DirectorInfo;
  footer?: FooterConfig;
}

const Footer: React.FC<FooterProps> = ({
  director = DIRECTOR_INFO,
  footer = DEFAULT_FOOTER
}) => {
  return (
    <footer className="bg-black border-t border-white/5 py-24 px-6">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-16">
        <div className="md:col-span-2">
          <h2 className="font-serif text-3xl text-white mb-8 tracking-widest">
            {footer.brandTitle || director.nameEn}<span className="text-yellow-500">.</span>
          </h2>
          <p className="text-neutral-500 text-sm leading-relaxed max-w-sm mb-10 font-light whitespace-pre-line">
            {footer.description}
          </p>
          <div className="flex space-x-8 text-xl">
            <a href={director.instagram} target="_blank" rel="noreferrer" className="text-neutral-500 hover:text-white transition-colors"><i className="fab fa-instagram"></i></a>
            <a href={director.youtube} target="_blank" rel="noreferrer" className="text-neutral-500 hover:text-white transition-colors"><i className="fab fa-youtube"></i></a>
          </div>
        </div>

        <div className="space-y-6">
          <h3 className="text-[10px] uppercase tracking-[0.4em] text-white font-bold">{footer.contactHeading}</h3>
          <ul className="space-y-4 text-sm text-neutral-400 font-light">
            <li><a href={`tel:${director.phone}`} className="hover:text-yellow-500 transition-colors">{director.phone}</a></li>
            <li><a href={`mailto:${director.email}`} className="hover:text-yellow-500 transition-colors">{director.email}</a></li>
            <li className="text-neutral-600 pt-2 uppercase text-[9px] tracking-widest">{footer.locationText}</li>
          </ul>
        </div>

        <div className="space-y-6">
          <h3 className="text-[10px] uppercase tracking-[0.4em] text-white font-bold">{footer.portfoliosHeading}</h3>
          <ul className="space-y-4 text-sm text-neutral-400 font-light">
            <li><a href={director.adPortfolio} target="_blank" rel="noreferrer" className="hover:text-yellow-500 transition-colors">{footer.adPortfolioLabel}</a></li>
            <li><a href={director.youtube} target="_blank" rel="noreferrer" className="hover:text-yellow-500 transition-colors">{footer.personalChannelLabel}</a></li>
            <li><Link to={footer.archiveLinkPath || '/directing'} className="hover:text-yellow-500 transition-colors">{footer.archiveLinkLabel}</Link></li>
          </ul>
        </div>
      </div>

      <div className="max-w-7xl mx-auto mt-24 pt-12 border-t border-white/5 flex flex-col md:flex-row justify-between items-center text-[9px] uppercase tracking-[0.3em] text-neutral-600 gap-4">
        <p>{footer.copyrightText}</p>
        <div className="flex items-center gap-6">
          <p className="italic">{footer.tagline}</p>
          <Link to="/admin" className="text-neutral-700 hover:text-yellow-500 transition-colors">
            Admin
          </Link>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
