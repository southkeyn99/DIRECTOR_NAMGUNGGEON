import React, { useEffect, useState, useCallback } from 'react';
import { HashRouter, Routes, Route, useLocation } from 'react-router-dom';
import { ProjectCategory, PortfolioData } from './types';
import { DEFAULT_PORTFOLIO_DATA } from './data';
import { fetchPublicPortfolio } from './utils/api';
import Home from './pages/Home';
import ProjectList from './pages/ProjectList';
import AdminDashboard from './pages/AdminDashboard';
import Navbar from './components/Navbar';
import Footer from './components/Footer';

const AppShell: React.FC = () => {
  const [portfolio, setPortfolio] = useState<PortfolioData>(DEFAULT_PORTFOLIO_DATA);
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');

  const refreshPortfolio = useCallback(async () => {
    try {
      const data = await fetchPublicPortfolio();
      setPortfolio(data);
    } catch {
      // Keep current state if transient network error occurs
    }
  }, []);

  useEffect(() => {
    refreshPortfolio();
  }, [refreshPortfolio]);

  useEffect(() => {
    if (!isAdminRoute) {
      refreshPortfolio();
    }
  }, [isAdminRoute, refreshPortfolio]);

  useEffect(() => {
    if (portfolio.siteSettings.siteTitle) {
      document.title = portfolio.siteSettings.siteTitle;
    }
    if (portfolio.siteSettings.siteDescription) {
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc) {
        metaDesc.setAttribute('content', portfolio.siteSettings.siteDescription);
      }
    }
  }, [portfolio.siteSettings]);

  const getCategoryTitle = (category: ProjectCategory): string | undefined => {
    const matched = portfolio.navItems.find((item) => item.category === category);
    return matched?.name;
  };

  if (isAdminRoute) {
    return (
      <>
        <ScrollToTop />
        <Routes>
          <Route
            path="/admin"
            element={<AdminDashboard onPortfolioUpdated={refreshPortfolio} />}
          />
          <Route
            path="/admin/*"
            element={<AdminDashboard onPortfolioUpdated={refreshPortfolio} />}
          />
        </Routes>
      </>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-black text-neutral-300">
      <Navbar
        navItems={portfolio.navItems}
        brandLogoText={portfolio.siteSettings.brandLogoText}
      />
      <main className="flex-grow">
        <ScrollToTop />
        <Routes>
          <Route
            path="/"
            element={
              <Home
                projects={portfolio.projects}
                director={portfolio.director}
                hero={portfolio.hero}
                homeSections={portfolio.homeSections}
              />
            }
          />
          <Route
            path="/directing"
            element={
              <ProjectList
                category={ProjectCategory.DIRECTING}
                projects={portfolio.projects}
                pageTitle={getCategoryTitle(ProjectCategory.DIRECTING)}
              />
            }
          />
          <Route
            path="/aifilm"
            element={
              <ProjectList
                category={ProjectCategory.AI_FILM}
                projects={portfolio.projects}
                pageTitle={getCategoryTitle(ProjectCategory.AI_FILM)}
              />
            }
          />
          <Route
            path="/producing"
            element={
              <ProjectList
                category={ProjectCategory.PRODUCING}
                projects={portfolio.projects}
                pageTitle={getCategoryTitle(ProjectCategory.PRODUCING)}
              />
            }
          />
          <Route
            path="/cinematography"
            element={
              <ProjectList
                category={ProjectCategory.CINEMATOGRAPHY}
                projects={portfolio.projects}
                pageTitle={getCategoryTitle(ProjectCategory.CINEMATOGRAPHY)}
              />
            }
          />
          <Route
            path="/commercial"
            element={
              <ProjectList
                category={ProjectCategory.COMMERCIAL}
                projects={portfolio.projects}
                pageTitle={getCategoryTitle(ProjectCategory.COMMERCIAL)}
              />
            }
          />
        </Routes>
      </main>
      <Footer director={portfolio.director} footer={portfolio.footer} />
    </div>
  );
};

const App: React.FC = () => {
  useEffect(() => {
    if (window.location.pathname === '/admin' && !window.location.hash) {
      window.location.replace('/#/admin');
    }
  }, []);

  return (
    <HashRouter>
      <AppShell />
    </HashRouter>
  );
};

const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

export default App;
