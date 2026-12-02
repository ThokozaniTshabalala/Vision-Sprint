import React from 'react';
import { Link } from 'react-router-dom';

function Footer() {
    return (
        <footer className="bg-gradient-to-r from-black via-gray-900 to-black py-8 text-white">
            <div className="container mx-auto px-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                       
                <div className="flex flex-col items-center md:items-start">
                  {/* Logo Section */}
                  <div className="logo flex items-center justify-center md:justify-start">
                    <Link to="/" aria-label="Vision Sprint Home">
                      <img
                      src="/vision_sprint_logo123.png"
                      alt="logo"
                      className="w-10"
                      />
                    </Link>
                   <h2 className="ml-5">Vision Sprint</h2>
                  </div>

                   {/* Footer Print Section */}
                  <div className="mt-5 md:mt-0 md:ml-10 group relative">
                    <img
                    src="/footer_print02_NO_BACKGROUND.png"
                    alt="footer print"
                    />
                  
                  </div>
                </div>


                    {/* Area 2: About Vision Sprint */}
                    <div className="about text-center md:text-left">
                        <h2 className="text-lg font-semibold mb-4">Vision Sprint</h2>
                        <ul className="space-y-2">
                            <li><a href="/#About" className="hover:text-gray-400">About</a></li>
                            <li><a href="/#Services" className="hover:text-gray-400">Our Services</a></li>
                            <li><a href="/#Portfolio" className="hover:text-gray-400">Portfolio</a></li>
                            <li><Link to="/discuss-project" className="hover:text-gray-400">Contact Us</Link></li>
                            <li><Link to="/discuss-project" className="hover:text-gray-400">Careers</Link></li>
                            <li><a href="/#About" className="hover:text-gray-400">Blog</a></li>
                        </ul>
                    </div>

                    {/* Area 3: Connect */}
                    <div className="connect text-center md:text-left">
                        <h2 className="text-lg font-semibold mb-4">Connect</h2>
                        <ul className="space-y-2">
                            <li><a href="/#Services" className="hover:text-gray-400">Our Services</a></li>
                            <li><Link to="/discuss-project" className="hover:text-gray-400">Contact Us</Link></li>
                            <li><Link to="/discuss-project" className="hover:text-gray-400">Get Started</Link></li>
                            <li><a href="/#About" className="hover:text-gray-400">Privacy Policy</a></li>
                            <li><a href="/#About" className="hover:text-gray-400">Terms of Service</a></li>
                        </ul>
                    </div>

                    {/* Area 4: Social Media */}
                    <div className="social-media text-center md:text-left">
                        <h2 className="text-lg font-semibold mb-4">Follow Us</h2>
                        <ul className="space-y-4">
                            <li>
                                <a href="https://www.linkedin.com/company/vision-sprint/" target="_blank" rel="noopener noreferrer" aria-label="Vision Sprint on LinkedIn" className="flex items-center justify-center space-x-2 text-white hover:text-gray-400 md:justify-start">
                                    <svg aria-hidden="true" focusable="false" className="w-4 h-4" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 448 512">
                                        <path fill="currentColor" d="M416 32H31.9C14.3 32 0 46.5 0 64.3v383.4C0 465.5 14.3 480 31.9 480H416c17.6 0 32-14.5 32-32.3V64.3c0-17.8-14.4-32.3-32-32.3zM135.4 416H69V202.2h66.5V416zm-33.2-243c-21.3 0-38.5-17.3-38.5-38.5S80.9 96 102.2 96c21.2 0 38.5 17.3 38.5 38.5 0 21.3-17.2 38.5-38.5 38.5zm285.8 243H352.1v-101c0-24.4-8.6-41.1-30.1-41.1c-16.4 0-26.1 11.2-30.4 22.1c-1.6 4-2 9.6-2 15.2V416H220.2c.4-163.8-.2-199.2-.2-213.8h62.6v30.3l.4.5c8.3-12.8 23.2-31.1 56.5-31.1c41.3 0 72.3 27.1 72.3 85.3V416z" />
                                    </svg>
                                    <span>LinkedIn</span>
                                </a>
                            </li>
                            <li>
                                <a href="https://www.instagram.com/vision_sprint/" target="_blank" rel="noopener noreferrer" aria-label="Vision Sprint on Instagram" className="flex items-center justify-center space-x-2 text-white hover:text-gray-400 md:justify-start">
                                    <svg aria-hidden="true" focusable="false" className="w-4 h-4" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none">
                                        <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="2" />
                                        <rect x="3" y="3" width="18" height="18" rx="5" stroke="currentColor" strokeWidth="2" />
                                        <circle cx="17.5" cy="6.5" r="1.5" fill="currentColor" />
                                    </svg>
                                    <span>Instagram</span>
                                </a>
                            </li>
                            <li>
                                <a href="https://www.tiktok.com/@vision_sprint" target="_blank" rel="noopener noreferrer" aria-label="Vision Sprint on TikTok" className="flex items-center justify-center space-x-2 text-white hover:text-gray-400 md:justify-start">
                                    <svg aria-hidden="true" focusable="false" className="w-4 h-4" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 448 512">
                                        <path fill="currentColor" d="M448 209.91a210.06 210.06 0 0 1-122.77-39.25V349.38A162.55 162.55 0 1 1 185 188.31V278.2a74.62 74.62 0 1 0 52.23 71.18V0l88 0a121.18 121.18 0 0 0 1.86 22.17A122.18 122.18 0 0 0 381 102.39a121.43 121.43 0 0 0 67 20.14Z" />
                                    </svg>
                                    <span>TikTok</span>
                                </a>
                            </li>
                            <li>
                                <a href="https://web.facebook.com/profile.php?id=61583584334568" target="_blank" rel="noopener noreferrer" aria-label="Vision Sprint on Facebook" className="flex items-center justify-center space-x-2 text-white hover:text-gray-400 md:justify-start">
                                    <svg aria-hidden="true" focusable="false" className="w-4 h-4" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 448 512">
                                        <path fill="currentColor" d="M448 80v352c0 26.5-21.5 48-48 48H48c-26.5 0-48-21.5-48-48V80c0-26.5 21.5-48 48-48h352c26.5 0 48 21.5 48 48zm-124.5 43h-42.3c-35.8 0-59.1 24.4-59.1 62.8v24.4h-35.7c-5.3 0-9.6 4.3-9.6 9.6v39.4c0 5.3 4.3 9.6 9.6 9.6h35.7v129.8c0 5.3 4.3 9.6 9.6 9.6h48.4c5.3 0 9.6-4.3 9.6-9.6V269.8h41.2c5.3 0 9.6-4.3 9.6-9.6v-39.4c0-5.3-4.3-9.6-9.6-9.6h-41.2v-18.6c0-14.6 3.5-20.6 20.6-20.6h20.7c5.3 0 9.6-4.3 9.6-9.6V132c0-5.3-4.3-9.6-9.6-9.6z" />
                                    </svg>
                                    <span>Facebook</span>
                                </a>
                            </li>
                        </ul>
                    </div>
                </div>
            </div>
        </footer>
    );
}

export default Footer;
