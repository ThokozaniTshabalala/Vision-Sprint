import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';

const serviceGroups = [
  {
    title: 'Software Development Services',
    items: [
      'Website/web app development',
      'User Experience Design',
      'Software Testing',
      'Application Migration',
      'Mobile app development',
    ],
  },
  {
    title: 'Business Consulting Services',
    items: [
      'AI and Digital Transformation Consulting',
      'IT Project Management',
      'Business Analysis Consulting Services',
      'Tech and AI Implementation',
      'Strategy and Operations Consulting',
    ],
  },
  {
    title: 'Digital marketing Services',
    items: [
      'Technical SEO & AI Search Optimization (AEO/GEO)',
      'Analytics & Conversion Tracking (GA4 & PostHog)',
      'Brand Identity & Visual Design',
      'Conversion Rate Optimization (CRO)',
      'Content Strategy & Local SEO',
    ],
  },
];

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isServicesOpen, setIsServicesOpen] = useState(false);
  const [isMobileServicesOpen, setIsMobileServicesOpen] = useState(false);
  const closeTimer = useRef(null);

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  // Keeps the mega menu open while focus/hover moves between the trigger and the panel
  const openServices = () => {
    clearTimeout(closeTimer.current);
    setIsServicesOpen(true);
  };
  const closeServices = () => {
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setIsServicesOpen(false), 120);
  };
  const servicesHandlers = {
    onMouseEnter: openServices,
    onMouseLeave: closeServices,
    onFocus: openServices,
    onBlur: closeServices,
  };

  return (
    <section className="relative bg-white w-full">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo section */}
          <Link to="/" className="flex items-center">
            <img src="/vision_sprint_logo123.png" alt="logo" className="w-10" />
            <h3 className="ml-4 font-semibold text-black">Vision Sprint</h3>
          </Link>

          {/* Desktop Navigation - Hidden below 815px */}
          <div className="hidden min-[815px]:flex space-x-8 items-center self-stretch">
            <div className="relative flex items-center self-stretch" {...servicesHandlers}>
              <a
                href="/#Services"
                aria-haspopup="true"
                aria-expanded={isServicesOpen}
                onClick={() => setIsServicesOpen(false)}
                className={`transition-colors duration-300 hover:text-orange-500 ${isServicesOpen ? 'text-orange-500' : 'text-gray-600'}`}
              >
                Our Services
              </a>
              {isServicesOpen && (
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-0 h-0 border-x-8 border-x-transparent border-b-8 border-b-[#f8f3ee]" />
              )}
            </div>
            <a href="/#Portfolio" className="text-gray-600 transition-colors duration-300 hover:text-orange-500">
              Portfolio
            </a>
            <Link to="/discuss-project" className="text-gray-600 transition-colors duration-300 hover:text-orange-500">
              Contact Us
            </Link>
            <Link to="/discuss-project" className="text-gray-600 transition-colors duration-300 hover:text-orange-500">
              Get Started
            </Link>
          </div>

          {/* Desktop Button - Hidden below 815px */}
          <div className="hidden min-[815px]:flex items-center">
            <Link to="/discuss-project" className="py-2 px-6 text-white bg-gradient-to-r from-orange-400 to-orange-600 rounded-md transition-all duration-300 hover:scale-105 focus:outline-none">
              Discuss a Project
            </Link>
          </div>

          {/* Mobile menu button - Visible below 815px */}
          <div className="min-[815px]:hidden">
            <button
              onClick={toggleMenu}
              className="p-2 rounded-md text-gray-600 hover:text-orange-500 focus:outline-none"
            >
              {isMenuOpen ? (
                // X icon
                <svg
                  className="h-6 w-6"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path d="M6 18L18 6M6 6l12 12"></path>
                </svg>
              ) : (
                // Hamburger icon
                <svg
                  className="h-6 w-6"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path d="M4 6h16M4 12h16M4 18h16"></path>
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Services mega menu - Desktop only */}
      {isServicesOpen && (
        <div
          className="hidden min-[815px]:block absolute top-16 left-0 w-full bg-[#f8f3ee] shadow-md z-50"
          {...servicesHandlers}
        >
          <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-4 gap-8">
            {serviceGroups.map((group) => (
              <div key={group.title}>
                <h4 className="text-orange-500 font-medium mb-5">{group.title}</h4>
                <ul className="space-y-3">
                  {group.items.map((item) => (
                    <li key={item}>
                      <a
                        href="/#Services"
                        onClick={() => setIsServicesOpen(false)}
                        className="text-sm text-gray-600 transition-colors duration-300 hover:text-orange-500"
                      >
                        {item}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <div>
              <h4 className="text-orange-500 font-medium mb-5">Launch in 14 Days</h4>
              <p className="text-sm text-gray-600">
                Need a <strong>high-converting website</strong> or <strong>MVP fast?</strong> See how our fixed-scope design &amp; dev sprints work.
              </p>
              <Link
                to="/discuss-project"
                onClick={() => setIsServicesOpen(false)}
                className="inline-block mt-8 py-1.5 px-6 text-sm text-orange-500 border border-orange-500 rounded-sm transition-colors duration-300 hover:bg-orange-500 hover:text-white"
              >
                View Sprint Packages
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Mobile menu - Visible below 815px */}
      {isMenuOpen && (
        <div className="min-[815px]:hidden absolute top-16 left-0 w-full bg-white shadow-lg z-50">
          <div className="px-4 pt-2 pb-4 space-y-4">
            <div>
              <button
                onClick={() => setIsMobileServicesOpen(!isMobileServicesOpen)}
                aria-expanded={isMobileServicesOpen}
                className="flex w-full items-center justify-between text-gray-600 hover:text-orange-500 transition-colors duration-300"
              >
                Our Services
                <svg
                  className={`h-4 w-4 transition-transform duration-300 ${isMobileServicesOpen ? 'rotate-180' : ''}`}
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path d="M6 9l6 6 6-6"></path>
                </svg>
              </button>
              {isMobileServicesOpen && (
                <div className="mt-3 p-4 bg-[#f8f3ee] rounded-md space-y-5">
                  {serviceGroups.map((group) => (
                    <div key={group.title}>
                      <h4 className="text-sm text-orange-500 font-medium mb-2">{group.title}</h4>
                      <ul className="space-y-2">
                        {group.items.map((item) => (
                          <li key={item}>
                            <a href="/#Services" onClick={toggleMenu} className="text-sm text-gray-600 hover:text-orange-500">
                              {item}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <a
              href="/#Portfolio"
              className="block text-gray-600 hover:text-orange-500 transition-colors duration-300"
            >
              Portfolio
            </a>
            <Link
              to="/discuss-project"
              className="block text-gray-600 hover:text-orange-500 transition-colors duration-300"
            >
              Contact Us
            </Link>
            <Link
              to="/discuss-project"
              className="block text-gray-600 hover:text-orange-500 transition-colors duration-300"
            >
              Get Started
            </Link>
            <Link to="/discuss-project" className="w-full py-2 px-6 text-white bg-gradient-to-r from-orange-400 to-orange-600 rounded-md transition-all duration-300 hover:scale-105 focus:outline-none text-center block">
              Discuss a Project
            </Link>
          </div>
        </div>
      )}
    </section>
  );
};

export default Header;
